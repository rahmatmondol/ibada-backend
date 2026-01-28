const { getPrismaClient } = require('../config/database');
const { ApiError, ErrorCodes } = require('../utils/apiError');
const { generateAudioUrl } = require('../middleware/upload');
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const fetch = require('node-fetch');

const prisma = getPrismaClient();

const uploadsDir = path.join(__dirname, '../uploads');
const ayahAudioDir = path.join(uploadsDir, 'ayah-audio');

// Ensure directory exists
if (!fs.existsSync(ayahAudioDir)) {
  fs.mkdirSync(ayahAudioDir, { recursive: true });
}

const downloadFile = (url, filename) => {
    return new Promise((resolve, reject) => {
        const protocol = url.startsWith('https') ? https : http;
        const filePath = path.join(ayahAudioDir, filename);
        const file = fs.createWriteStream(filePath);
        
        protocol.get(url, response => {
            if (response.statusCode !== 200) {
                file.close();
                fs.unlink(filePath, () => {}); 
                reject(new Error(`Failed to download file: ${response.statusCode}`));
                return;
            }
            response.pipe(file);
            file.on('finish', () => {
                file.close();
                resolve();
            });
        }).on('error', err => {
            file.close();
            fs.unlink(filePath, () => {});
            reject(err);
        });
    });
};

/**
 * Service for handling Quran import operations
 */
class QuranImportService {
  /**
   * Import Surah from Edition
   */
  async importSurahFromEdition(editionId, number, totalPoints = null, hadith = null) {
    try {
      // Fetch requested edition + Multiple Translations + Audio
      // We must fetch them separately because the /editions/ endpoint is not reliable for mixed types or large payloads
      
      const translationEditions = [
        { id: 'en.asad', lang: 'en' },
        { id: 'bn.bengali', lang: 'bn' },
        { id: 'ur.jalandhry', lang: 'ur' },
        { id: 'id.indonesian', lang: 'id' },
        { id: 'fr.hamidullah', lang: 'fr' }
      ];

      const fetchPromises = [
          fetch(`http://api.alquran.cloud/v1/surah/${number}/${editionId}`),
          fetch(`http://api.alquran.cloud/v1/surah/${number}/ar.alafasy`),
          ...translationEditions.map(te => fetch(`http://api.alquran.cloud/v1/surah/${number}/${te.id}`))
      ];

      const responses = await Promise.all(fetchPromises);
      const jsonPromises = responses.map(r => r.json());
      const dataResults = await Promise.all(jsonPromises);

      // Validate base edition
      const editionDataJson = dataResults[0];
      if (editionDataJson.code !== 200) throw new Error(editionDataJson.data || 'Failed to fetch Surah edition');
      
      const surahData = editionDataJson.data;
      const surahInfo = surahData; // Basic info

      // Audio data
      const audioDataJson = dataResults[1];
      const audioData = audioDataJson.code === 200 ? audioDataJson.data : null;
      
      // Translation data maps
      const translationMaps = {};
      // dataResults[2] starts translations
      for (let i = 0; i < translationEditions.length; i++) {
          const result = dataResults[i + 2];
          if (result.code === 200) {
              const map = new Map(result.data.ayahs.map(a => [a.number, a.text]));
              translationMaps[translationEditions[i].lang] = map;
          }
      }

      // Upsert Surah
      const surah = await prisma.quranSurah.upsert({
        where: { number: surahInfo.number },
        update: {
            name: surahInfo.name,
            englishName: surahInfo.englishName,
            englishNameTranslation: surahInfo.englishNameTranslation,
            revelationType: surahInfo.revelationType,
            numberOfAyahs: surahInfo.numberOfAyahs,
            ...(totalPoints !== null && { totalPoints }),
            ...(hadith !== null && { hadith })
        },
        create: {
            number: surahInfo.number,
            name: surahInfo.name,
            englishName: surahInfo.englishName,
            englishNameTranslation: surahInfo.englishNameTranslation,
            revelationType: surahInfo.revelationType,
            numberOfAyahs: surahInfo.numberOfAyahs,
            totalPoints: totalPoints || 0,
            hadith: hadith || null
        }
      });
      
      const audioMap = new Map(audioData?.ayahs.map(a => [a.number, a]) || []);

      // Upsert Ayahs
      for (let i = 0; i < surahData.ayahs.length; i++) {
        const ayah = surahData.ayahs[i];
        const audioAyah = audioMap.get(ayah.number);

        // Ensure Juz exists
        await prisma.quranJuz.upsert({
            where: { number: ayah.juz },
            update: {},
            create: {
                number: ayah.juz,
                name: `Juz ${ayah.juz}`,
                startSurahNumber: surahInfo.number, // Approximation
                startAyahNumber: ayah.numberInSurah,
                endSurahNumber: surahInfo.number, 
                endAyahNumber: ayah.numberInSurah,
                surahCount: 0 // Placeholder
            }
        });

        // Prepare translations
        const translations = {};
        for (const lang in translationMaps) {
             const text = translationMaps[lang].get(ayah.number);
             if (text) translations[lang] = text;
        }

        // Handle Audio Download
        let audioFilename = null;
        let audioUrlToSave = audioAyah ? audioAyah.audio : null;

        if (audioAyah && audioAyah.audio) {
            try {
                // Use a consistent naming convention: s{Surah}_a{Ayah}.mp3
                const filename = `s${surahInfo.number}_a${ayah.numberInSurah}_${Date.now()}.mp3`;

                // Check if file already exists with this pattern (ignoring timestamp)
                const existingFiles = fs.readdirSync(ayahAudioDir).filter(f => 
                    f.startsWith(`s${surahInfo.number}_a${ayah.numberInSurah}_`) && f.endsWith('.mp3')
                );

                // Delete existing files
                for (const file of existingFiles) {
                    try {
                        fs.unlinkSync(path.join(ayahAudioDir, file));
                        console.log(`Deleted existing audio file: ${file}`);
                    } catch (e) {
                        console.warn(`Failed to delete existing file ${file}:`, e.message);
                    }
                }

                await downloadFile(audioAyah.audio, filename);
                audioFilename = filename;
                audioUrlToSave = generateAudioUrl(audioFilename);
            } catch (err) {
                console.error(`Failed to download audio for Surah ${surahInfo.number} Ayah ${ayah.numberInSurah}:`, err.message);
            }
        }

        await prisma.quranAyah.upsert({
            where: { number: ayah.number },
            update: {
                text: ayah.text,
                audioUrl: audioUrlToSave,
                translations: JSON.stringify(translations),
                juz: ayah.juz,
                manzil: ayah.manzil,
                page: ayah.page,
                ruku: ayah.ruku,
                sajda: typeof ayah.sajda === 'boolean' ? ayah.sajda : (ayah.sajda ? true : false),
                hizbQuarter: ayah.hizbQuarter
            },
            create: {
                number: ayah.number,
                surahNumber: surahInfo.number,
                numberInSurah: ayah.numberInSurah,
                text: ayah.text,
                audioUrl: audioUrlToSave,
                translations: JSON.stringify(translations),
                juz: ayah.juz,
                manzil: ayah.manzil,
                page: ayah.page,
                ruku: ayah.ruku,
                sajda: typeof ayah.sajda === 'boolean' ? ayah.sajda : (ayah.sajda ? true : false),
                hizbQuarter: ayah.hizbQuarter
            }
        });
      }

      return surah;
    } catch (error) {
      console.error('Import Surah Error:', error);
      throw new ApiError(500, `Failed to import Surah: ${error.message}`);
    }
  }

  /**
   * Import Juz from Edition
   */
  async importJuzFromEdition(editionId, number) {
    try {
      // Fetch separately to avoid API limitations/errors with multiple editions
      const translationEditions = [
        { id: 'en.asad', lang: 'en' },
        { id: 'bn.bengali', lang: 'bn' },
        { id: 'ur.jalandhry', lang: 'ur' },
        { id: 'id.indonesian', lang: 'id' },
        { id: 'fr.hamidullah', lang: 'fr' }
      ];

      const fetchPromises = [
          fetch(`http://api.alquran.cloud/v1/juz/${number}/${editionId}`),
          fetch(`http://api.alquran.cloud/v1/juz/${number}/ar.alafasy`),
          ...translationEditions.map(te => fetch(`http://api.alquran.cloud/v1/juz/${number}/${te.id}`))
      ];

      const responses = await Promise.all(fetchPromises);
      const jsonPromises = responses.map(r => r.json());
      const dataResults = await Promise.all(jsonPromises);

      // Validate base edition
      const editionDataJson = dataResults[0];
      if (editionDataJson.code !== 200) throw new Error(editionDataJson.data || 'Failed to fetch Juz from API');

      const juzData = editionDataJson.data;
      const juzInfo = juzData;

      // Audio data
      const audioDataJson = dataResults[1];
      const audioData = audioDataJson.code === 200 ? audioDataJson.data : null;

      // Translation data maps
      const translationMaps = {};
      // dataResults[2] starts translations
      for (let i = 0; i < translationEditions.length; i++) {
          const result = dataResults[i + 2];
          if (result.code === 200) {
              // Map ayah number -> text
              const map = new Map(result.data.ayahs.map(a => [a.number, a.text]));
              translationMaps[translationEditions[i].lang] = map;
          }
      }

      // Upsert Juz
      const juz = await prisma.quranJuz.upsert({
        where: { number: juzInfo.number },
        update: {
            surahCount: Object.keys(juzInfo.surahs).length,
        },
        create: {
            number: juzInfo.number,
            name: `Juz ${juzInfo.number}`,
            surahCount: Object.keys(juzInfo.surahs).length,
            startSurahNumber: 0, 
            startAyahNumber: 0,
            endSurahNumber: 0,
            endAyahNumber: 0
        }
      });

      // Iterate Ayahs
      // We will map by global number to be safe.
      const audioMap = new Map(audioData?.ayahs.map(a => [a.number, a]) || []);

      for (const ayah of juzData.ayahs) {
         const audioAyah = audioMap.get(ayah.number);

         // Ensure Surah exists
         await prisma.quranSurah.upsert({
             where: { number: ayah.surah.number },
             update: {},
             create: {
                 number: ayah.surah.number,
                 name: ayah.surah.name,
                 englishName: ayah.surah.englishName,
                 englishNameTranslation: ayah.surah.englishNameTranslation,
                 revelationType: ayah.surah.revelationType,
                 numberOfAyahs: ayah.surah.numberOfAyahs
             }
         });

         // Prepare translations
         const translations = {};
         for (const lang in translationMaps) {
             const text = translationMaps[lang].get(ayah.number);
             if (text) translations[lang] = text;
         }

         // Handle Audio Download
        let audioFilename = null;
        let audioUrlToSave = audioAyah ? audioAyah.audio : null;

        if (audioAyah && audioAyah.audio) {
            try {
                // Use a consistent naming convention: s{Surah}_a{Ayah}.mp3
                const filename = `s${ayah.surah.number}_a${ayah.numberInSurah}_${Date.now()}.mp3`;

                // Check if file already exists with this pattern (ignoring timestamp)
                const existingFiles = fs.readdirSync(ayahAudioDir).filter(f => 
                    f.startsWith(`s${ayah.surah.number}_a${ayah.numberInSurah}_`) && f.endsWith('.mp3')
                );

                // Delete existing files
                for (const file of existingFiles) {
                    try {
                        fs.unlinkSync(path.join(ayahAudioDir, file));
                        console.log(`Deleted existing audio file: ${file}`);
                    } catch (e) {
                        console.warn(`Failed to delete existing file ${file}:`, e.message);
                    }
                }

                await downloadFile(audioAyah.audio, filename);
                audioFilename = filename;
                audioUrlToSave = generateAudioUrl(audioFilename);
            } catch (err) {
                console.error(`Failed to download audio for Ayah ${ayah.number}:`, err.message);
                // Keep audioUrlToSave as remote URL if download fails
            }
        }

         await prisma.quranAyah.upsert({
            where: { number: ayah.number },
            update: {
                text: ayah.text,
                audioUrl: audioUrlToSave,
                translations: JSON.stringify(translations),
                juz: ayah.juz,
                manzil: ayah.manzil,
                page: ayah.page,
                ruku: ayah.ruku,
                sajda: typeof ayah.sajda === 'boolean' ? ayah.sajda : (ayah.sajda ? true : false),
                hizbQuarter: ayah.hizbQuarter
            },
            create: {
                number: ayah.number,
                surahNumber: ayah.surah.number,
                numberInSurah: ayah.numberInSurah,
                text: ayah.text,
                audioUrl: audioUrlToSave,
                translations: JSON.stringify(translations),
                juz: ayah.juz,
                manzil: ayah.manzil,
                page: ayah.page,
                ruku: ayah.ruku,
                sajda: typeof ayah.sajda === 'boolean' ? ayah.sajda : (ayah.sajda ? true : false),
                hizbQuarter: ayah.hizbQuarter
            }
        });
      }

      return juz;
    } catch (error) {
      console.error('Import Juz Error:', error);
      throw new ApiError(500, `Failed to import Juz: ${error.message}`);
    }
  }
}

module.exports = new QuranImportService();

const { amolAdminSystemPrompt, amolAdminTools } = require('../services/amolAiContext');
const amolAdminService = require('../services/amolAdminService');
const { ApiError } = require('../utils/apiError');
const { generateImageUrl } = require('../middleware/upload');

class AmolAdminController {
  async getAiContext(req, res, next) {
    try {
      res.json({
        success: true,
        data: {
          systemPrompt: amolAdminSystemPrompt,
          tools: amolAdminTools
        }
      });
    } catch (error) { next(error); }
  }

  async getAmols(req, res, next) {
    try {
      const { page = 1, limit = 20, category, type, search, status } = req.query;
      const userId = req.user?.id;
      const amols = await amolAdminService.getAmols({
        page: parseInt(page),
        limit: parseInt(limit),
        category,
        type,
        search,
        status,
        userId
      });
      res.json({ success: true, message: 'Amols retrieved successfully', data: amols });
    } catch (error) { next(error); }
  }

  async getAmol(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;
      const amol = await amolAdminService.getAmolById(id, userId);
      res.json({ success: true, message: 'Amol retrieved successfully', data: amol });
    } catch (error) { next(error); }
  }

  async createAmol(req, res, next) {
    try {
      const { amolType, difficulty, ...validAmolData } = req.body;
      const createdBy = req.user.id;
      const amolData = {
        ...validAmolData,
        amolType: amolType || 'one_time',
        targetCount: parseInt(validAmolData.targetCount || 0),
        rewardPoints: parseInt(validAmolData.rewardPoints || 0)
      };
      if (validAmolData.isActive !== undefined) amolData.isActive = String(validAmolData.isActive) === 'true';
      if (validAmolData.canGroup !== undefined) amolData.canGroup = String(validAmolData.canGroup) === 'true';
      
      if (req.file) {
        amolData.imageUrl = generateImageUrl(req.file.filename, 'amol');
      }
      const amol = await amolAdminService.createAmol({ ...amolData, createdBy });
      res.status(201).json({ success: true, message: 'Amol created successfully', data: amol });
    } catch (error) { next(error); }
  }

  async updateAmol(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      if (req.file) {
        updateData.imageUrl = generateImageUrl(req.file.filename, 'amol');
      }

      // Convert boolean fields if they are strings
      if (updateData.isActive !== undefined) {
        updateData.isActive = String(updateData.isActive) === 'true';
      }
      if (updateData.canGroup !== undefined) {
        updateData.canGroup = String(updateData.canGroup) === 'true';
      }
      // Also handle numbers that might come as strings
      if (updateData.targetCount) updateData.targetCount = parseInt(updateData.targetCount);
      if (updateData.rewardPoints) updateData.rewardPoints = parseInt(updateData.rewardPoints);

      const amol = await amolAdminService.updateAmol(id, updateData);
      res.json({ success: true, message: 'Amol updated successfully', data: amol });
    } catch (error) { next(error); }
  }

  async deleteAmol(req, res, next) {
    try {
      const { id } = req.params;
      await amolAdminService.deleteAmol(id);
      res.json({ success: true, message: 'Amol deleted successfully' });
    } catch (error) { next(error); }
  }

  async getAmolCategories(req, res, next) {
    try {
      const { includeChildren } = req.query;
      const categories = await amolAdminService.getCategories({
        includeChildren: includeChildren === 'true',
        onlyRoots: false
      });
      res.json({ success: true, message: 'Amol categories retrieved successfully', data: { categories } });
    } catch (error) { next(error); }
  }

  async getAmolCategory(req, res, next) {
    try {
      const { id } = req.params;
      const category = await amolAdminService.getCategory(id);
      res.json({ success: true, message: 'Amol category retrieved successfully', data: category });
    } catch (error) { next(error); }
  }

  async getAmolSubCategory(req, res, next) {
    try {
      const { id } = req.params;
      const subCategory = await amolAdminService.getSubCategory(id);
      res.json({ success: true, message: 'Amol subcategory retrieved successfully', data: subCategory });
    } catch (error) { next(error); }
  }

  async createAmolCategory(req, res, next) {
    try {
      const categoryData = req.body;
      if (req.file) {
        categoryData.imageUrl = generateImageUrl(req.file.filename, 'amol');
      }
      const category = await amolAdminService.createCategory(categoryData);
      res.status(201).json({ success: true, message: 'Amol category created successfully', data: category });
    } catch (error) { next(error); }
  }

  async updateAmolCategory(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      if (req.file) {
        updateData.imageUrl = generateImageUrl(req.file.filename, 'amol');
      }
      const category = await amolAdminService.updateCategory(id, updateData);
      res.json({ success: true, message: 'Amol category updated successfully', data: category });
    } catch (error) { next(error); }
  }

  async deleteAmolCategory(req, res, next) {
    try {
      const { id } = req.params;
      await amolAdminService.deleteCategory(id);
      res.json({ success: true, message: 'Amol category deleted successfully' });
    } catch (error) { next(error); }
  }

  async getAmolSubCategories(req, res, next) {
    try {
      const { categoryId } = req.params;
      const subCategories = await amolAdminService.getSubCategories(categoryId);
      res.json({ success: true, message: 'Subcategories retrieved successfully', data: { subCategories } });
    } catch (error) { next(error); }
  }

  async getAllAmolSubCategories(req, res, next) {
    try {
      const subCategories = await amolAdminService.getAllSubCategories();
      res.json({ success: true, message: 'All subcategories retrieved successfully', data: { subCategories } });
    } catch (error) { next(error); }
  }

  async createAmolSubCategory(req, res, next) {
    try {
      const subCategoryData = req.body;
      if (req.file) {
        subCategoryData.imageUrl = generateImageUrl(req.file.filename, 'amol');
      }

      // Convert isActive to boolean if it's a string
      if (typeof subCategoryData.isActive === 'string') {
        subCategoryData.isActive = subCategoryData.isActive === 'true';
      }

      // Rename parentId to categoryId if needed (client might send parentId)
      if (subCategoryData.parentId && !subCategoryData.categoryId) {
        subCategoryData.categoryId = subCategoryData.parentId;
        delete subCategoryData.parentId;
      }

      const subCategory = await amolAdminService.createSubCategory(subCategoryData);
      res.status(201).json({ success: true, message: 'Subcategory created successfully', data: subCategory });
    } catch (error) { next(error); }
  }

  async updateAmolSubCategory(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      if (req.file) {
        updateData.imageUrl = generateImageUrl(req.file.filename, 'amol');
      }

      // Convert isActive to boolean if it's a string
      if (typeof updateData.isActive === 'string') {
        updateData.isActive = updateData.isActive === 'true';
      }

      const subCategory = await amolAdminService.updateSubCategory(id, updateData);
      res.json({ success: true, message: 'Subcategory updated successfully', data: subCategory });
    } catch (error) { next(error); }
  }

  async deleteAmolSubCategory(req, res, next) {
    try {
      const { id } = req.params;
      await amolAdminService.deleteSubCategory(id);
      res.json({ success: true, message: 'Subcategory deleted successfully' });
    } catch (error) { next(error); }
  }

  async setJuzSelection(req, res, next) {
    try {
      const { id } = req.params;
      const { juzNumber } = req.body;
      if (typeof juzNumber !== 'number') {
        throw new ApiError(400, 'juzNumber must be a number');
      }
      const selection = await amolAdminService.setJuzSelection(id, juzNumber);
      res.status(201).json({ success: true, message: 'Juz selection set', data: selection });
    } catch (error) { next(error); }
  }

  async getJuzSelection(req, res, next) {
    try {
      const { id } = req.params;
      const selection = await amolAdminService.getJuzSelection(id);
      res.json({ success: true, message: 'Juz selection retrieved', data: selection });
    } catch (error) { next(error); }
  }

  async deleteJuzSelection(req, res, next) {
    try {
      const { id } = req.params;
      await amolAdminService.deleteJuzSelection(id);
      res.json({ success: true, message: 'Juz selection deleted' });
    } catch (error) { next(error); }
  }

  async uploadAyahAudio(req, res, next) {
    try {
      const { surahNumber, ayahNumber } = req.params;
      const file = req.file;
      if (!file) {
        throw new ApiError(400, 'Audio file is required');
      }
      const result = await amolAdminService.setAyahAudio(parseInt(surahNumber), parseInt(ayahNumber), file.filename);
      res.status(201).json({ success: true, message: 'Ayah audio uploaded', data: result });
    } catch (error) { next(error); }
  }

  async setAyahTranslations(req, res, next) {
    try {
      const { surahNumber, ayahNumber } = req.params;
      const { translations } = req.body;
      if (!Array.isArray(translations) || translations.length === 0) {
        throw new ApiError(400, 'translations must be a non-empty array');
      }
      const result = await amolAdminService.setAyahTranslations(parseInt(surahNumber), parseInt(ayahNumber), translations);
      res.json({ success: true, message: 'Ayah translations updated', data: result });
    } catch (error) { next(error); }
  }

  async setSurahMetadata(req, res, next) {
    try {
      const { number } = req.params;
      const data = req.body;
      const result = await amolAdminService.setSurahMetadata(parseInt(number), data);
      res.json({ success: true, message: 'Surah metadata updated', data: result });
    } catch (error) { next(error); }
  }

  async setJuzMetadata(req, res, next) {
    try {
      const { number } = req.params;
      const data = req.body;
      const result = await amolAdminService.setJuzMetadata(parseInt(number), data);
      res.json({ success: true, message: 'Juz metadata updated', data: result });
    } catch (error) { next(error); }
  }

  async setAyahMetadata(req, res, next) {
    try {
      const { surahNumber, ayahNumber } = req.params;
      const data = req.body;
      const result = await amolAdminService.setAyahMetadata(parseInt(surahNumber), parseInt(ayahNumber), data);
      res.json({ success: true, message: 'Ayah metadata updated', data: result });
    } catch (error) { next(error); }
  }

  async getSurahs(req, res, next) {
    try {
      const data = await amolAdminService.getSurahs();
      res.json({ success: true, message: 'Surahs retrieved', data });
    } catch (error) { next(error); }
  }

  // get ayah by surah number and ayah number
  async getAyah(req, res, next) {
    try {
      const { surahNumber } = req.params;
      const data = await amolAdminService.getAyah(parseInt(surahNumber));
      res.json({ success: true, message: 'Ayah retrieved', data });
    } catch (error) { next(error); }
  }

  async updateSurah(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const surah = await amolAdminService.updateSurah(id, updateData);
      res.json({ success: true, message: 'Surah updated', data: surah });
    } catch (error) { next(error); }
  }

  async deleteSurah(req, res, next) {
    try {
      const { id } = req.params;
      await amolAdminService.deleteSurah(id);
      res.json({ success: true, message: 'Surah deleted' });
    } catch (error) { next(error); }
  }

  // get all zuzs
  async getJuzs(req, res, next) {
    try {
      const data = await amolAdminService.getJuzs();
      res.json({ success: true, message: 'Juzs retrieved', data });
    } catch (error) { next(error); }
  }

  // delete juz
  async deleteJuz(req, res, next) {
    try {
      const { id } = req.params;
      await amolAdminService.deleteJuz(id);
      res.json({ success: true, message: 'Juz deleted' });
    } catch (error) { next(error); }
  }

  // update juz
  async updateJuz(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;
      const juz = await amolAdminService.updateJuz(id, updateData);
      res.json({ success: true, message: 'Juz updated', data: juz });
    } catch (error) { next(error); }
  }

  async importSurahFromEdition(req, res, next) {
    try {
      const { editionId, number } = req.params;
      const { totalPoints, hadith } = req.body;
      const result = await amolAdminService.importSurahFromEdition(editionId, parseInt(number), totalPoints, hadith);
      res.status(201).json({ success: true, message: 'Surah imported', data: result });
    } catch (error) { next(error); }
  }

  async importJuzFromEdition(req, res, next) {
    try {
      const { editionId, number } = req.params;
      const result = await amolAdminService.importJuzFromEdition(editionId, parseInt(number));
      res.status(201).json({ success: true, message: 'Juz imported', data: result });
    } catch (error) { next(error); }
  }

  async listEditionLanguages(req, res, next) {
    try {
      const data = await amolAdminService.listEditionLanguages();
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async listEditionsByLanguage(req, res, next) {
    try {
      const { language } = req.params;
      const data = await amolAdminService.listEditionsByLanguage(language);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async listEditionTypes(req, res, next) {
    try {
      const data = await amolAdminService.listEditionTypes();
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async listEditionsByType(req, res, next) {
    try {
      const { type } = req.params;
      const data = await amolAdminService.listEditionsByType(type);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async listEditionFormats(req, res, next) {
    try {
      const data = await amolAdminService.listEditionFormats();
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }

  async listEditionsByFormat(req, res, next) {
    try {
      const { format } = req.params;
      const data = await amolAdminService.listEditionsByFormat(format);
      res.json({ success: true, data });
    } catch (error) { next(error); }
  }
}

module.exports = new AmolAdminController();

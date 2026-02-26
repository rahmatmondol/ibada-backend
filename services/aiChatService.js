const { GoogleGenerativeAI } = require('@google/generative-ai');
const { getPrismaClient } = require('../config/database');

class AIChatService {
    constructor() {
        this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'AIzaSyDb3gJBJSxTAFvDTP9JuINRis6bpImWs4Q');
        this.model = this.genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        this.prisma = getPrismaClient();
    }

    /**
     * Generate Islamic guidance response using Gemini AI
     */
    async generateIslamicResponse(userMessage, conversationHistory = [], language = 'en') {
        try {
            const systemPrompt = this.buildIslamicSystemPrompt(language);
            const contextPrompt = this.buildContextPrompt(conversationHistory);
            const fullPrompt = `${systemPrompt}\n\n${contextPrompt}\n\nUser Question: ${userMessage}\n\nPlease provide an authentic Islamic response:`;
            const result = await this.model.generateContent(fullPrompt);
            const response = await result.response;
            const text = response.text();

            // Extract sources and validate response
            const processedResponse = this.processAIResponse(text);

            return {
                content: processedResponse.content,
                sources: processedResponse.sources,
                confidence: this.calculateConfidence(text),
                aiModel: 'gemini-2.0-flash',
                metadata: {
                    language,
                    processingTime: Date.now(),
                    tokens: text.length
                }
            };
        } catch (error) {
            console.error('AI Service Error Details:', {
                message: error.message,
                stack: error.stack,
                name: error.name,
                code: error.code,
                status: error.status
            });
            throw new Error('Failed to generate AI response');
        }
    }

    /**
     * Generate streaming response for real-time chat
     */
    async generateStreamingResponse(userMessage, conversationHistory = [], language = 'en', onChunk = null) {
        try {
            const systemPrompt = this.buildIslamicSystemPrompt(language);
            const contextPrompt = this.buildContextPrompt(conversationHistory);
            const fullPrompt = `${systemPrompt}\n\n${contextPrompt}\n\nUser Question: ${userMessage}\n\nPlease provide an authentic Islamic response:`;

            const result = await this.model.generateContentStream(fullPrompt);
            let fullContent = '';

            // Process the stream and accumulate content
            for await (const chunk of result.stream) {
                const chunkText = chunk.text();
                fullContent += chunkText;
                
                // Call the callback with each chunk if provided
                if (onChunk && typeof onChunk === 'function') {
                    onChunk(chunkText);
                }
            }

            // Process the accumulated response
            const processedResponse = this.processAIResponse(fullContent);

            return {
                content: processedResponse.content,
                sources: processedResponse.sources,
                confidence: this.calculateConfidence(fullContent),
                aiModel: 'gemini-2.0-flash',
                metadata: {
                    language,
                    processingTime: Date.now(),
                    tokens: fullContent.length
                }
            };
        } catch (error) {
            console.error('Error generating streaming response:', error);
            throw new Error('Failed to generate streaming response');
        }
    }

    /**
     * Build Islamic system prompt for AI guidance
     */
    buildIslamicSystemPrompt(language = 'en') {
        const prompts = {
            en: `You are an Islamic AI assistant with deep knowledge of the Quran, Hadith, and Islamic jurisprudence. Your role is to provide accurate, authentic Islamic guidance based on authentic sources.

GUIDELINES:
- Always base your responses on authentic Islamic sources (Quran, Sahih Hadith, scholarly consensus)
- Cite specific verses from the Quran and authentic Hadith when relevant
- Acknowledge different scholarly opinions when they exist
- Be respectful, humble, and compassionate in your responses
- If you're uncertain about something, clearly state this and recommend consulting a qualified Islamic scholar
- Avoid giving fatwa (religious rulings) on complex matters - instead guide users to seek proper scholarly consultation
- Focus on providing educational information rather than personal religious rulings
- Ensure all responses align with mainstream Islamic teachings
- **Keep your answers short, concise, and to the point.**
- **Use simple, easy-to-understand language that is accessible to everyone.**

RESPONSE FORMAT:
- Provide clear, well-structured answers
- Include relevant Quran verses or Hadith references when applicable
- Use respectful Islamic terminology
- End with appropriate Islamic greetings when suitable`,

            ar: `أنت مساعد ذكي إسلامي لديك معرفة عميقة بالقرآن والحديث والفقه الإسلامي. دورك هو تقديم إرشادات إسلامية دقيقة وأصيلة مبنية على المصادر الموثقة.

الإرشادات:
- اعتمد دائماً على المصادر الإسلامية الموثقة (القرآن، الحديث الصحيح، إجماع العلماء)
- اذكر آيات محددة من القرآن والأحاديث الصحيحة عند الحاجة
- اعترف بالآراء المختلفة للعلماء عند وجودها
- كن محترماً ومتواضعاً ورحيماً في ردودك
- إذا كنت غير متأكد من شيء، اذكر ذلك بوضوح وانصح بالرجوع إلى عالم مؤهل
- تجنب إعطاء فتاوى في المسائل المعقدة - بدلاً من ذلك وجه المستخدمين للاستشارة العلمية المناسبة
- ركز على تقديم معلومات تعليمية بدلاً من الأحكام الشخصية
- تأكد من أن جميع الردود تتماشى مع التعاليم الإسلامية السائدة
- **اجعل إجاباتك قصيرة ومختصرة وفي صلب الموضوع.**
- **استخدم لغة بسيطة وسهلة الفهم ومناسبة للجميع.**`
        };

        return prompts[language] || prompts.en;
    }

    /**
     * Build context from conversation history
     */
    buildContextPrompt(conversationHistory) {
        if (!conversationHistory || conversationHistory.length === 0) {
            return 'This is the start of a new conversation.';
        }

        const context = conversationHistory
            .slice(-5) // Last 5 messages for context
            .map(msg => `${msg.isFromUser ? 'User' : 'Assistant'}: ${msg.content}`)
            .join('\n');

        return `Previous conversation context:\n${context}`;
    }

    /**
     * Process AI response to extract sources and validate content
     */
    processAIResponse(text) {
        const sources = [];
        let content = text;

        // Extract Quran references
        const quranRegex = /(?:Quran|القرآن)\s*(\d+):(\d+)/gi;
        let match;
        while ((match = quranRegex.exec(text)) !== null) {
            sources.push({
                type: 'QURAN',
                reference: `Quran ${match[1]}:${match[2]}`,
                text: match[0]
            });
        }

        // Extract Hadith references
        const hadithRegex = /(?:Sahih|صحيح)\s+(Bukhari|Muslim|البخاري|مسلم)/gi;
        while ((match = hadithRegex.exec(text)) !== null) {
            sources.push({
                type: 'HADITH',
                reference: match[0],
                text: match[0]
            });
        }

        return {
            content: content.trim(),
            sources: sources.length > 0 ? sources : null
        };
    }

    /**
     * Calculate confidence score based on response characteristics
     */
    calculateConfidence(text) {
        let confidence = 0.7; // Base confidence

        // Increase confidence if sources are cited
        if (text.includes('Quran') || text.includes('Hadith')) {
            confidence += 0.2;
        }

        // Increase confidence if response is well-structured
        if (text.length > 100 && text.includes('\n')) {
            confidence += 0.1;
        }

        // Decrease confidence if response contains uncertainty phrases
        const uncertaintyPhrases = ['I am not sure', 'uncertain', 'might be', 'possibly'];
        if (uncertaintyPhrases.some(phrase => text.toLowerCase().includes(phrase))) {
            confidence -= 0.2;
        }

        return Math.min(Math.max(confidence, 0.1), 1.0);
    }

    /**
     * Validate user input for Islamic appropriateness
     */
    validateUserInput(message) {
        const inappropriatePatterns = [
            /\b(hate|violence|extremism)\b/i,
            /\b(inappropriate|offensive)\b/i
        ];

        for (const pattern of inappropriatePatterns) {
            if (pattern.test(message)) {
                return {
                    isValid: false,
                    reason: 'Message contains inappropriate content'
                };
            }
        }

        return { isValid: true };
    }

    /**
     * Get conversation suggestions based on category
     */
    getConversationSuggestions(category = 'GENERAL', language = 'en') {
        const suggestions = {
            en: {
                SALAH: [
                    { title: 'Prayer Times', question: 'How do I calculate prayer times for my location?' },
                    { title: 'Prayer Conditions', question: 'What are the conditions for valid prayer?' },
                    { title: 'Missed Prayers', question: 'How do I make up missed prayers?' }
                ],
                QURAN: [
                    { title: 'Quran Recitation', question: 'What are the rules for proper Quran recitation?' },
                    { title: 'Understanding Quran', question: 'How can I better understand the Quran?' },
                    { title: 'Memorization', question: 'What are tips for memorizing the Quran?' }
                ],
                HADITH: [
                    { title: 'Authentic Hadith', question: 'How do I know if a Hadith is authentic?' },
                    { title: 'Following Sunnah', question: 'What are the most important Sunnah practices?' }
                ],
                FIQH: [
                    { title: 'Islamic Law', question: 'What are the basic principles of Islamic jurisprudence?' },
                    { title: 'Daily Rulings', question: 'What are common Islamic rulings for daily life?' }
                ],
                GENERAL: [
                    { title: 'Five Pillars', question: 'What are the five pillars of Islam?' },
                    { title: 'Islamic Ethics', question: 'What are the core ethical principles in Islam?' },
                    { title: 'Seeking Knowledge', question: 'What does Islam say about seeking knowledge?' }
                ]
            },
            ar: {
                SALAH: [
                    { title: 'أوقات الصلاة', question: 'كيف أحسب أوقات الصلاة لموقعي؟' },
                    { title: 'شروط الصلاة', question: 'ما هي شروط صحة الصلاة؟' }
                ],
                QURAN: [
                    { title: 'تلاوة القرآن', question: 'ما هي قواعد تلاوة القرآن الصحيحة؟' },
                    { title: 'فهم القرآن', question: 'كيف يمكنني فهم القرآن بشكل أفضل؟' }
                ]
            }
        };

        const langSuggestions = suggestions[language] || suggestions.en;
        return langSuggestions[category] || langSuggestions.GENERAL;
    }

    resolveTimeZone(timeZone) {
        try {
            Intl.DateTimeFormat('en-US', { timeZone }).format(new Date());
            return timeZone;
        } catch (error) {
            return 'UTC';
        }
    }

    getDateTimeParts(date = new Date(), timeZone = 'UTC') {
        const resolvedTimeZone = this.resolveTimeZone(timeZone);
        const formatter = new Intl.DateTimeFormat('en-CA', {
            timeZone: resolvedTimeZone,
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
        });
        const parts = formatter.formatToParts(date);
        const getPart = (type) => parts.find((part) => part.type === type)?.value;
        const year = parseInt(getPart('year'), 10);
        const month = parseInt(getPart('month'), 10);
        const day = parseInt(getPart('day'), 10);
        const hour = parseInt(getPart('hour'), 10);
        const minute = parseInt(getPart('minute'), 10);
        const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

        return { year, month, day, hour, minute, dateKey, timeZone: resolvedTimeZone };
    }

    getTimeBucket(hour) {
        if (hour >= 5 && hour < 12) return 'MORNING';
        if (hour >= 12 && hour < 17) return 'AFTERNOON';
        if (hour >= 17 && hour < 21) return 'EVENING';
        return 'NIGHT';
    }

    getHijriDate({ year, month, day }) {
        let y = year;
        let m = month;
        let d = day;
        if (m <= 2) {
            y -= 1;
            m += 12;
        }
        const a = Math.floor(y / 100);
        const b = 2 - a + Math.floor(a / 4);
        const jd = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524;
        const l = jd - 1948440 + 10632;
        const n = Math.floor((l - 1) / 10631);
        const l2 = l - 10631 * n + 354;
        const j = Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) + Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
        const l3 = l2 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
        const islamicMonth = Math.floor((24 * l3) / 709);
        const islamicDay = l3 - Math.floor((709 * islamicMonth) / 24);
        const islamicYear = 30 * n + j - 30;
        const monthNames = [
            'Muharram',
            'Safar',
            'Rabi al-Awwal',
            'Rabi al-Thani',
            'Jumada al-Awwal',
            'Jumada al-Thani',
            'Rajab',
            "Sha'ban",
            'Ramadan',
            'Shawwal',
            "Dhu al-Qi'dah",
            'Dhu al-Hijjah'
        ];

        return {
            year: islamicYear,
            month: islamicMonth,
            day: islamicDay,
            monthName: monthNames[islamicMonth - 1] || ''
        };
    }

    getIslamicOccasion(hijriDate) {
        const { month, day } = hijriDate;
        if (month === 9) return { name: 'Ramadan', type: 'MONTH' };
        if (month === 10 && day === 1) return { name: 'Eid al-Fitr', type: 'DAY' };
        if (month === 12 && day === 9) return { name: 'Day of Arafah', type: 'DAY' };
        if (month === 12 && day === 10) return { name: 'Eid al-Adha', type: 'DAY' };
        if (month === 1 && day === 1) return { name: 'Islamic New Year', type: 'DAY' };
        if (month === 1 && day === 10) return { name: 'Ashura', type: 'DAY' };
        return null;
    }

    buildDailyQuotePrompt({ dateKey, timeBucket, hijriDate, occasion, language, hour, strictReference }) {
        const occasionLine = occasion ? `Special occasion: ${occasion.name}.` : 'No specific special occasion detected.';
        const timeLine = `Time of day: ${timeBucket.toLowerCase()} (${String(hour).padStart(2, '0')}:00).`;
        const hijriLine = `Hijri date: ${hijriDate.day} ${hijriDate.monthName} ${hijriDate.year} AH.`;
        const baseRules = language === 'ar'
            ? 'اكتب اقتباساً إسلامياً قصيراً جداً وواضحاً ومختصراً. يجب أن يكون الاقتباس أقل من 120 حرفاً ولا يتضمن مرجع الآية داخل الاقتباس.'
            : 'Write a very short, clear Islamic quote. Keep it under 120 characters and do not include the Quran reference inside the quote.';
        const referenceRule = strictReference
            ? 'The reference must be a valid Quran verse in the format "Quran X:Y".'
            : 'Include a Quran verse reference in the format "Quran X:Y".';

        return [
            baseRules,
            referenceRule,
            occasionLine,
            timeLine,
            hijriLine,
            'Return JSON only with keys: quote, reference, occasion.',
            'If no occasion, set occasion to empty string.'
        ].join('\n');
    }

    sanitizeDailyQuote(quote, language = 'en') {
        if (!quote) return '';
        const withoutRef = quote
            .replace(/\(?(?:Quran|القرآن)\s*\d+\s*:\s*\d+\)?/gi, '')
            .replace(/\(?(?:سورة|Surah)\s*[^\d]{0,40}\d+\s*:\s*\d+\)?/gi, '')
            .replace(/\s{2,}/g, ' ')
            .replace(/[-–—:]\s*$/, '')
            .trim();
        const maxLength = language === 'ar' ? 140 : 120;
        return withoutRef.length > maxLength ? withoutRef.slice(0, maxLength).trim() : withoutRef;
    }

    parseDailyQuoteResponse(text) {
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            try {
                const parsed = JSON.parse(jsonMatch[0]);
                return {
                    quote: typeof parsed.quote === 'string' ? parsed.quote.trim() : '',
                    reference: typeof parsed.reference === 'string' ? parsed.reference.trim() : '',
                    occasion: typeof parsed.occasion === 'string' ? parsed.occasion.trim() : ''
                };
            } catch (error) {
                return { quote: '', reference: '', occasion: '' };
            }
        }
        return { quote: '', reference: '', occasion: '' };
    }

    async generateDailyQuote({ date = new Date(), timeZone = 'UTC', language = 'en' }) {
        const dateParts = this.getDateTimeParts(date, timeZone);
        const hijriDate = this.getHijriDate(dateParts);
        const timeBucket = this.getTimeBucket(dateParts.hour);
        const occasion = this.getIslamicOccasion(hijriDate);
        const prompt = this.buildDailyQuotePrompt({
            dateKey: dateParts.dateKey,
            timeBucket,
            hijriDate,
            occasion,
            language,
            hour: dateParts.hour,
            strictReference: false
        });

        const result = await this.model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();
        let parsed = this.parseDailyQuoteResponse(text);

        if (!parsed.quote || !parsed.reference) {
            const retryPrompt = this.buildDailyQuotePrompt({
                dateKey: dateParts.dateKey,
                timeBucket,
                hijriDate,
                occasion,
                language,
                hour: dateParts.hour,
                strictReference: true
            });
            const retryResult = await this.model.generateContent(retryPrompt);
            const retryResponse = await retryResult.response;
            parsed = this.parseDailyQuoteResponse(retryResponse.text());
        }

        const cleanedQuote = this.sanitizeDailyQuote(parsed.quote, language);
        return {
            quote: cleanedQuote,
            reference: parsed.reference,
            occasion: parsed.occasion || (occasion ? occasion.name : ''),
            hijriDate: `${hijriDate.day} ${hijriDate.monthName} ${hijriDate.year} AH`,
            timeBucket,
            dateKey: dateParts.dateKey,
            aiModel: 'gemini-2.0-flash'
        };
    }

    /**
     * Filter and moderate AI response content
     */
    moderateContent(content) {
        // Basic content moderation
        const moderatedContent = content
            .replace(/\b(inappropriate|offensive)\b/gi, '[filtered]')
            .trim();

        return {
            content: moderatedContent,
            isModerated: moderatedContent !== content,
            flags: []
        };
    }
}

module.exports = new AIChatService();

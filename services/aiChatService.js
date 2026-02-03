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
import { Highlight, Message } from './types';
import { GoogleGenAI } from '@google/genai';
import { CONFIG, validateConfig } from './config';

// Validate configuration on startup
validateConfig();

// Initialize Gemini API securely
const genAI = new GoogleGenAI({ apiKey: CONFIG.GENAI_API_KEY });

// Create context menu on installation
chrome.runtime.onInstalled.addListener(() => {
    chrome.contextMenus.create({
        id: 'saveHighlight',
        title: 'Save to Highlight',
        contexts: ['selection']
    });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
    if (info.menuItemId === 'saveHighlight' && info.selectionText && tab?.id) {
        const highlight: Highlight = {
            id: Date.now().toString(),
            text: info.selectionText,
            url: tab.url || '',
            title: tab.title || '',
            timestamp: Date.now()
        };

        saveHighlight(highlight).then(() => {
            chrome.tabs.sendMessage(tab.id!, {
                type: 'SHOW_CONFIRMATION',
                data: { message: '✓ Highlight saved!', success: true }
            });
        }).catch((error) => {
            console.error('Error saving highlight:', error);
            chrome.tabs.sendMessage(tab.id!, {
                type: 'SHOW_CONFIRMATION',
                data: { message: '❌ Failed to save!', success: false }
            });
        });
    }
});

// Listen for messages from content script and popup
chrome.runtime.onMessage.addListener((message: Message, sender, sendResponse) => {
    switch (message.type) {
        case 'SAVE_HIGHLIGHT':
            saveHighlight(message.data).then(() => {
                sendResponse({ success: true });
            }).catch((error) => {
                console.error('Error saving:', error);
                sendResponse({ success: false, error: error.message });
            });
            return true;

        case 'GET_HIGHLIGHTS':
            getHighlights().then((highlights) => {
                sendResponse({ highlights });
            }).catch((error) => {
                console.error('Error getting highlights:', error);
                sendResponse({ highlights: [] });
            });
            return true;

        case 'DELETE_HIGHLIGHT':
            deleteHighlight(message.data).then(() => {
                sendResponse({ success: true });
            }).catch((error) => {
                console.error('Error deleting:', error);
                sendResponse({ success: false });
            });
            return true;

        case 'SUMMARIZE':
            summarizeText(message.data).then((summary) => {
                sendResponse({ summary });
            }).catch((error) => {
                console.error('Error summarizing:', error);
                sendResponse({ summary: 'Unable to generate summary. Please try again.' });
            });
            return true;
    }
    return true;
});

async function saveHighlight(highlight: Highlight): Promise<void> {
    try {
        const result = await chrome.storage.local.get('highlights') as { highlights?: Highlight[] };
        const highlights: Highlight[] = result.highlights || [];
        highlights.unshift(highlight);
        await chrome.storage.local.set({ highlights });
        console.log('Highlight saved:', highlight);
    } catch (error) {
        console.error('Error in saveHighlight:', error);
        throw error;
    }
}

async function getHighlights(): Promise<Highlight[]> {
    try {
        const result = await chrome.storage.local.get('highlights') as { highlights?: Highlight[] };
        console.log('Retrieved highlights:', result.highlights);
        return result.highlights || [];
    } catch (error) {
        console.error('Error in getHighlights:', error);
        return [];
    }
}

async function deleteHighlight(id: string): Promise<void> {
    try {
        const result = await chrome.storage.local.get('highlights') as { highlights?: Highlight[] };
        const highlights: Highlight[] = result.highlights || [];
        const filtered = highlights.filter(h => h.id !== id);
        await chrome.storage.local.set({ highlights: filtered });
        console.log('Highlight deleted:', id);
    } catch (error) {
        console.error('Error in deleteHighlight:', error);
        throw error;
    }
}

/**
 * Summarize text using Google GenAI with comprehensive input validation and error handling
 * @param text Input text to summarize
 * @returns Summarized text or error message
 */
async function summarizeText(text: string): Promise<string> {
    // Input validation
    if (!text || typeof text !== 'string') {
        console.warn('Invalid input: Text must be a non-empty string');
        return 'Invalid input. Please provide a valid text to summarize.';
    }

    // Trim and validate text length
    const trimmedText = text.trim();
    const MAX_TEXT_LENGTH = 5000; // Prevent processing extremely long texts
    const MIN_TEXT_LENGTH = 10;   // Prevent summarizing very short texts

    if (trimmedText.length < MIN_TEXT_LENGTH) {
        console.warn(`Text too short for summarization: ${trimmedText.length} characters`);
        return 'Text is too short to summarize. Please provide more context.';
    }

    if (trimmedText.length > MAX_TEXT_LENGTH) {
        console.warn(`Text exceeds maximum length: ${trimmedText.length} characters`);
        return `Text is too long (${trimmedText.length} characters). Please limit to ${MAX_TEXT_LENGTH} characters.`;
    }

    try {
        // Sanitize input to prevent potential injection
        const sanitizedText = trimmedText.replace(/[<>]/g, '');
        
        console.log(`Summarizing text (${sanitizedText.length} chars): ${sanitizedText.substring(0, 100)}...`);

        // Generate summary with more specific prompt
        const prompt = `Provide a concise, clear 2-3 sentence summary of the following text, focusing on key points:\n\n${sanitizedText}`;
        
        const result = await genAI.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [{ role: 'user', parts: [{ text: prompt }] }]
        });

        const response = result.text?.trim() || 'No summary could be generated.';

        if (!response) {
            console.warn('Empty summary generated');
            return 'Unable to generate a meaningful summary.';
        }

        console.log('Summary generated successfully');
        return response;
    } catch (error) {
        // Comprehensive error logging and handling
        console.error('Detailed error during text summarization:', error);
        
        if (error instanceof Error) {
            // Specific error type handling
            if (error.name === 'RateLimitError') {
                return 'Summarization service is currently overloaded. Please try again later.';
            }
            if (error.name === 'NetworkError') {
                return 'Network error. Please check your internet connection.';
            }
            return `Summarization failed: ${error.message}`;
        }
        
        // Fallback for unexpected error types
        return 'An unexpected error occurred during summarization. Please try again.';
    }
}
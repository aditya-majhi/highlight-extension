import { Highlight, Message } from './types';
import { GoogleGenAI } from '@google/genai';

// Initialize Gemini API
const API_KEY = process.env.GOOGLE_GENAI_API_KEY || '';
const genAI = new GoogleGenAI({ apiKey: API_KEY });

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

async function summarizeText(text: string): Promise<string> {
    try {
        // Input validation
        if (!text || text.trim().length === 0) {
            return 'No text provided for summarization.';
        }

        if (text.length > 5000) {
            return 'Text is too long. Please provide a shorter text.';
        }

        console.log('Starting summarization for text:', text.substring(0, 100) + '...');

        // Generate summary
        const prompt = `Please provide a brief summary of the following text in 2-3 sentences:\n\n${text}`;
        const result = await genAI.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });
        const response = result.text || 'No summary generated.';

        console.log('Summary generated successfully:', response);
        return response;
    } catch (error) {
        console.error('Error summarizing text:', error);
        if (error instanceof Error) {
            return `Unable to generate summary: ${error.message}`;
        }
        return 'Unable to generate summary. Please try again.';
    }
}
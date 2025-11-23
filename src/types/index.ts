export interface Highlight {
    id: string;
    text: string;
    url: string;
    title: string;
    timestamp: number;
    summary?: string;
}

export interface Message {
    type: 'SAVE_HIGHLIGHT' | 'GET_HIGHLIGHTS' | 'DELETE_HIGHLIGHT' | 'SUMMARIZE';
    data?: any;
}
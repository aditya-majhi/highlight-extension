import React, { useState, useEffect } from "react";
import { Highlight } from "../types/index";
import "./popup.css";

const Popup: React.FC = () => {
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [summarizing, setSummarizing] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHighlights();
  }, []);

  const loadHighlights = async () => {
    try {
      setLoading(true);
      const response = await chrome.runtime.sendMessage({
        type: "GET_HIGHLIGHTS",
      });
      console.log("Popup received highlights:", response.highlights);
      setHighlights(response.highlights || []);
    } catch (error) {
      console.error("Error loading highlights:", error);
      setHighlights([]);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Delete this highlight?")) {
      await chrome.runtime.sendMessage({ type: "DELETE_HIGHLIGHT", data: id });
      await loadHighlights();
    }
  };

  const handleSummarize = async (id: string, text: string) => {
    setSummarizing(id);

    const response = await chrome.runtime.sendMessage({
      type: "SUMMARIZE",
      data: text,
    });

    // Update highlight with summary
    const updatedHighlights = highlights.map((h) =>
      h.id === id ? { ...h, summary: response.summary } : h
    );

    await chrome.storage.local.set({ highlights: updatedHighlights });
    setHighlights(updatedHighlights);
    setSummarizing(null);
  };

  const formatDate = (timestamp: number): string => {
    const date = new Date(timestamp);
    return (
      date.toLocaleDateString() +
      " " +
      date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })
    );
  };

  const truncateUrl = (url: string): string => {
    return url.length > 50 ? url.substring(0, 47) + "..." : url;
  };

  if (loading) {
    return (
      <div className="popup-container">
        <div className="popup-header">
          <h1>Saved Highlights</h1>
        </div>
        <div className="highlights-container">
          <div className="empty-state">Loading...</div>
        </div>
      </div>
    );
  }

  if (highlights.length === 0) {
    return (
      <div className="popup-container">
        <div className="popup-header">
          <h1>Saved Highlights</h1>
        </div>
        <div className="highlights-container">
          <div className="empty-state">
            No highlights saved yet. Right-click on selected text and choose
            "Save to Highlight"!
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="popup-container">
      <div className="popup-header">
        <h1>Saved Highlights</h1>
      </div>
      <div className="highlights-container">
        {highlights.map((highlight) => (
          <div key={highlight.id} className="highlight-item">
            <div className="highlight-header">
              <div className="highlight-title">{highlight.title}</div>
              <button
                className="delete-btn"
                onClick={() => handleDelete(highlight.id)}
              >
                ×
              </button>
            </div>
            <div className="highlight-text">{highlight.text}</div>
            <div className="highlight-meta">
              <a
                href={highlight.url}
                target="_blank"
                rel="noopener noreferrer"
                className="highlight-url"
              >
                {truncateUrl(highlight.url)}
              </a>
              <span className="highlight-date">
                {formatDate(highlight.timestamp)}
              </span>
            </div>
            <div className="highlight-actions">
              <button
                className="summarize-btn"
                onClick={() => handleSummarize(highlight.id, highlight.text)}
                disabled={summarizing === highlight.id}
              >
                {summarizing === highlight.id
                  ? "⏳ Summarizing..."
                  : "✨ Summarize"}
              </button>
            </div>
            {highlight.summary && (
              <div className="highlight-summary">{highlight.summary}</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Popup;

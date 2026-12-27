'use client';

import { useState, useEffect } from 'react';

const VIBEUNCLE_PROJECT_ID = 'deck-dash';
const VIBEUNCLE_API_BASE = 'https://api.vibeuncle.com/webhook';
const VIBEUNCLE_SHEET_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSvN4ywySe7KwWLKUyq5E8YHgshEVVMGsib31Kk-eCazw56A950fKPxX4Y6-qV1CnGx9laEeSBfjBOo/pub?gid=0&single=true&output=csv';

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function parseVibeUncleCSV(text: string): Record<string, string>[] {
  const lines = text.trim().split('\n');
  const headers = parseCSVLine(lines[0]).map(h => h.trim().toLowerCase().replace(/\s+/g, '_'));
  return lines.slice(1).map(line => {
    const values = parseCSVLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((header, index) => {
      obj[header] = values[index]?.trim() || '';
    });
    return obj;
  });
}

export function VibeUncleHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const [likes, setLikes] = useState(0);
  const [views, setViews] = useState(0);
  const [hasLiked, setHasLiked] = useState(false);

  useEffect(() => {
    // Fetch stats
    fetch(VIBEUNCLE_SHEET_URL)
      .then(res => res.text())
      .then(text => {
        setHasLiked(localStorage.getItem(`vibeuncle_liked_${VIBEUNCLE_PROJECT_ID}`) === 'true');
        const data = parseVibeUncleCSV(text);
        const project = data.find(p => p.id === VIBEUNCLE_PROJECT_ID || p.icon_url?.includes('deck-dash'));
        if (project) {
          setLikes(parseInt(project.likes) || 0);
          setViews(parseInt(project.views) || 0);
        }
      })
      .catch(err => console.error('Error fetching stats:', err));

    // Track view
    const viewKey = `vibeuncle_viewed_${VIBEUNCLE_PROJECT_ID}`;
    if (!sessionStorage.getItem(viewKey)) {
      fetch(`${VIBEUNCLE_API_BASE}/vibeuncle-view`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project_id: VIBEUNCLE_PROJECT_ID, action: 'view', timestamp: new Date().toISOString() })
      }).catch(err => console.error('Error sending view:', err));
      sessionStorage.setItem(viewKey, 'true');
    }
  }, []);

  // Expose toggle function globally for the logo to call
  useEffect(() => {
    (window as unknown as { toggleVibeUncleBar?: () => void }).toggleVibeUncleBar = () => setIsOpen(prev => !prev);
    return () => {
      delete (window as unknown as { toggleVibeUncleBar?: () => void }).toggleVibeUncleBar;
    };
  }, []);

  const handleLike = () => {
    if (hasLiked || localStorage.getItem(`vibeuncle_liked_${VIBEUNCLE_PROJECT_ID}`)) return;
    setLikes(prev => prev + 1);
    setHasLiked(true);
    localStorage.setItem(`vibeuncle_liked_${VIBEUNCLE_PROJECT_ID}`, 'true');
    fetch(`${VIBEUNCLE_API_BASE}/vibeuncle-like`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: VIBEUNCLE_PROJECT_ID, action: 'like', timestamp: new Date().toISOString() })
    }).catch(err => console.error('Error sending like:', err));
  };

  const handleShare = async () => {
    const shareData = { title: 'Deck Dash', text: 'See the picture, pick the answer. Race against time!', url: window.location.href };
    try {
      if (navigator.share) await navigator.share(shareData);
      else await navigator.clipboard.writeText(window.location.href);
    } catch (err) {
      console.error('Share failed:', err);
    }
  };

  return (
    <>

      {/* Top Bar */}
      <div
        className={`fixed top-0 left-0 right-0 z-[200] overflow-hidden shadow-lg transition-all duration-300 ease-out ${
          isOpen ? 'max-h-20 opacity-100' : 'max-h-0 opacity-0'
        }`}
        style={{ background: 'linear-gradient(135deg, #FF6B6B 0%, #FF5252 100%)' }}
      >
        <div className="flex items-center justify-between px-4 py-3">
          <a
            href="https://vibeuncle.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-white font-bold text-xs tracking-wide hover:underline leading-tight"
          >
            MADE BY<br />VIBEUNCLE.COM
          </a>
          <div className="flex items-center gap-4">
            {/* Like Button */}
            <button
              onClick={handleLike}
              className={`flex items-center gap-1.5 transition-transform ${hasLiked ? 'cursor-default' : 'hover:scale-110'}`}
            >
              <svg className="w-5 h-5" fill={hasLiked ? 'white' : 'none'} stroke="white" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/>
              </svg>
              <span className="text-white font-bold text-lg">{likes}</span>
            </button>
            {/* View Counter */}
            <div className="flex items-center gap-1.5">
              <svg className="w-5 h-5" fill="none" stroke="white" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
              </svg>
              <span className="text-white font-bold text-lg">{views}</span>
            </div>
            {/* Share Button */}
            <button onClick={handleShare} className="p-1 hover:bg-white/20 rounded transition-colors">
              <svg className="w-5 h-5" fill="none" stroke="white" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"/>
              </svg>
            </button>
            {/* Close Button */}
            <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-white/20 rounded transition-colors ml-2">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6L6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Spacer when bar is open */}
      <div className={`transition-all duration-300 ease-out ${isOpen ? 'h-[52px]' : 'h-0'}`} />
    </>
  );
}

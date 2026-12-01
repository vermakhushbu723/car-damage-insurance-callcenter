/**
 * Line icons of the claim journey tracker (Figma): every circle keeps its own
 * icon -- done steps are filled blue, pending ones light blue; no tick marks.
 */
const PATHS = {
    // document with a plus
    intimation: (
        <>
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M14 3v5h5" />
            <path d="M12 11v6M9 14h6" />
        </>
    ),
    // person with a check
    'handler-allocation': (
        <>
            <circle cx="9" cy="8" r="4" />
            <path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 3.4 1.05" />
            <path d="m15.5 18 2 2 4-4" />
        </>
    ),
    // document with a magnifier
    'claim-details': (
        <>
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4" />
            <path d="M14 3v5h5v3" />
            <circle cx="16.5" cy="16.5" r="3" />
            <path d="m21 21-2.4-2.4" />
        </>
    ),
    // AI chip
    'ai-ila': (
        <>
            <rect x="6" y="6" width="12" height="12" rx="2" />
            <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
            <path d="M9.2 15 11 9l1.8 6M9.8 13h2.4M15 9v6" />
        </>
    ),
    // clipboard with a check
    'handler-ila': (
        <>
            <rect x="8" y="2" width="8" height="4" rx="1" />
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            <path d="m9 14 2 2 4-4" />
        </>
    ),
    // clipboard with lines
    fla: (
        <>
            <rect x="8" y="2" width="8" height="4" rx="1" />
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            <path d="M12 11h4M12 16h4M8 11h.01M8 16h.01" />
        </>
    ),
    // wallet
    'survey-paybill': (
        <>
            <path d="M19 7V5a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2" />
            <path d="M3 6v13a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-3" />
        </>
    ),
    // document with lines
    dms: (
        <>
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M14 3v5h5" />
            <path d="M9 13h6M9 17h6M9 9h1" />
        </>
    ),
};

export default function StageIcon({ stage, size = 24 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {PATHS[stage] ?? PATHS.dms}
        </svg>
    );
}

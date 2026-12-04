/** Escape regex special chars. */
function escapeRegex(input) {
    return String(input).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Whole-word keyword match (case-insensitive).
 * @param {string} text
 * @param {string[]} keywords
 * @returns {boolean}
 */
function matchesAnyKeywordWordBoundary(text, keywords) {
    const source = String(text || '');
    const list = Array.isArray(keywords) ? keywords : [];
    return list.some((kw) => {
        const pattern = new RegExp(`\\b${escapeRegex(kw)}\\b`, 'i');
        return pattern.test(source);
    });
}

/** Simple English word stemmer (strips common suffixes). */
function simpleStem(word) {
    if (word.length <= 3) return word;
    if (word.endsWith('ing') && word.length > 4) return word.slice(0, -3);
    if (word.endsWith('ed') && word.length > 3) return word.slice(0, -2);
    if (word.endsWith('es') && word.length > 3) return word.slice(0, -2);
    if (word.endsWith('s') && word.length > 3) return word.slice(0, -1);
    return word;
}

/** Strip emoji characters to avoid inflating non-ASCII ratio. */
function stripEmoji(text = '') {
    // Includes joiners/variation selectors/keycap marks that leave non-ASCII residue in ZWJ sequences.
    const emojiRegex = /[\p{Extended_Pictographic}\p{Regional_Indicator}\u200D\u20E3\uFE0E\uFE0F\u{E0020}-\u{E007F}]/gu;
    return text.replace(emojiRegex, '');
}

/** Remove http(s) and www URLs so link gibberish doesn't skew language checks. */
function stripUrls(text = '') {
    return String(text).replace(/(?:https?:\/\/|www\.)\S+/gi, ' ').replace(/\s+/g, ' ').trim();
}

/** Get the display name for a Telegram user object. */
function getUserDisplayName(user) {
    const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim();
    return fullName || user.username || '';
}

/** Extract a username from text (strips leading @). */
function extractUsername(text) {
    const match = text.match(/@?(\w+)/);
    return match ? match[1] : null;
}

/**
 * Extract combined text content from a Telegram message for similarity caching.
 * Includes main text/caption and quoted text when present.
 */
function getTextContent(msg) {
    const text = (msg?.text || '').trim();
    const caption = (msg?.caption || '').trim();
    const main = text || caption || '';
    const quoteText = (msg?.quote?.text || msg?.quote?.caption || '').trim();
    if (quoteText && main) {
        return `[Quoted]: ${quoteText}\n\n${main}`;
    }
    if (quoteText) {
        return `[Quoted]: ${quoteText}`;
    }
    return main;
}

/**
 * Truncate text to a maximum length with ellipsis
 * @param {string} text - Text to truncate
 * @param {number} maxLength - Maximum UTF-16 length, including the suffix
 * @param {string} suffix - Suffix to append when truncated (default: '...')
 * @returns {string} Truncated text
 */
function truncate(text, maxLength, suffix = '...') {
    const str = String(text || '');
    if (!Number.isFinite(maxLength)) return str;

    const limit = Math.max(0, Math.floor(maxLength));
    if (str.length <= limit) return str;

    const marker = String(suffix ?? '');
    const safePrefix = (value, length) => {
        const prefix = value.slice(0, Math.max(0, length));
        const lastCodeUnit = prefix.charCodeAt(prefix.length - 1);
        return lastCodeUnit >= 0xD800 && lastCodeUnit <= 0xDBFF
            ? prefix.slice(0, -1)
            : prefix;
    };

    if (marker.length >= limit) return safePrefix(marker, limit);
    return safePrefix(str, limit - marker.length) + marker;
}

module.exports = {
    escapeRegex,
    matchesAnyKeywordWordBoundary,
    simpleStem,
    stripEmoji,
    stripUrls,
    getUserDisplayName,
    extractUsername,
    getTextContent,
    truncate,
};



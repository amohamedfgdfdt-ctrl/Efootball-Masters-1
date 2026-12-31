/* Efootball Masters — remove emoji glyphs from all rendered UI text. */
(function (root) {
  "use strict";

  const substitutions = new Map([
    ["🏴", "ENG"], ["🏆", "كأس"], ["⚽", "كرة"], ["🛡", "دفاع"],
    ["🧤", "حارس"], ["🌟", "نجمة"], ["💯", "100"], ["🧱", "دفاع"],
    ["💎", "مميز"], ["🥅", "مرمى"], ["🤝", "تعادل"], ["🎯", "هدف"],
    ["🎩", "مهارة"], ["🔥", "قوي"], ["🏅", "ميدالية"], ["👥", "لاعبون"],
    ["📅", "تاريخ"], ["📈", "تقدم"], ["🎢", "تذبذب"], ["🎁", "مكافأة"],
    ["🧠", "ذكاء"], ["🏁", "بطولة"], ["📋", "قائمة"], ["👑", "بطل"],
    ["📊", "إحصاء"], ["⚔", "مواجهة"], ["🎆", "احتفال"], ["⚠️", "تنبيه"],
    ["⚠", "تنبيه"], ["🔔", "إشعار"], ["👤", "لاعب"], ["📦", "أرشيف"],
    ["🗑", "حذف"], ["🎉", "احتفال"], ["🔍", "بحث"], ["🗓", "تاريخ"],
    ["💾", "حفظ"], ["🖼", "صورة"], ["📄", "ملف"], ["❌", "×"],
    ["✅", "✓"], ["🎲", "قرعة"], ["🔐", "حماية"], ["🤝", "تعاون"]
  ]);

  const flagPattern = /\p{Regional_Indicator}{2}/gu;
  const emojiPattern = /(?:[0-9#*]\uFE0F?\u20E3)|(?:\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?)*(?:[\u{1F3FB}-\u{1F3FF}])?)/gu;

  function stripEmoji(value) {
    let text = String(value ?? "");
    for (const [glyph, replacement] of substitutions) text = text.split(glyph).join(replacement);
    text = text.replace(flagPattern, pair => Array.from(pair, char =>
      String.fromCharCode(char.codePointAt(0) - 0x1F1E6 + 65)
    ).join(""));
    return text.replace(emojiPattern, "").replace(/\uFE0F|\uFE0E|\u200D|\u20E3/g, "");
  }

  function sanitizeElement(element) {
    if (!element || element.nodeType !== 1) return;
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/i.test(element.tagName)) return;
    for (const name of ["aria-label", "title", "alt", "placeholder", "value"]) {
      if (element.hasAttribute(name)) {
        const oldValue = element.getAttribute(name);
        const nextValue = stripEmoji(oldValue);
        if (oldValue !== nextValue) element.setAttribute(name, nextValue);
      }
    }
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const node of nodes) {
      const nextValue = stripEmoji(node.nodeValue);
      if (node.nodeValue !== nextValue) node.nodeValue = nextValue;
    }
    for (const child of element.children) sanitizeElement(child);
  }

  function start() {
    if (!root.document || !root.document.body || start.active) return;
    start.active = true;
    sanitizeElement(root.document.body);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === "characterData") {
          const nextValue = stripEmoji(record.target.nodeValue);
          if (record.target.nodeValue !== nextValue) record.target.nodeValue = nextValue;
        }
        for (const node of record.addedNodes || []) {
          if (node.nodeType === 1) sanitizeElement(node);
          else if (node.nodeType === 3) {
            const nextValue = stripEmoji(node.nodeValue);
            if (node.nodeValue !== nextValue) node.nodeValue = nextValue;
          }
        }
        if (record.type === "attributes" && record.target.nodeType === 1) {
          const name = record.attributeName;
          const oldValue = record.target.getAttribute(name);
          const nextValue = stripEmoji(oldValue);
          if (oldValue !== nextValue) record.target.setAttribute(name, nextValue);
        }
      }
    });
    observer.observe(root.document.body, {
      subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ["aria-label", "title", "alt", "placeholder", "value"]
    });
  }

  const api = { stripEmoji, start };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.EFTM_NoEmoji = api;
  if (root.document) {
    if (root.document.body) start();
    else root.document.addEventListener("DOMContentLoaded", start, { once: true });
  }
})(typeof window !== "undefined" ? window : globalThis);

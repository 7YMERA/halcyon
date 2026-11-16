// Keep the PlayCanvas scene; change only the visible brand copy it adds later.
const brandCopy = new Map([
  ['INTELLIGENCE\nAT PLANETARY SCALE', 'FROM SPARK\nTO PIXEL'],
  ['Orchestrating the foundation of artificial intelligence\nfrom the edge of the atmosphere.', 'A digital inspiration lab\nturning physical-world sparks into creative work.'],
  ['INTELLIGENCE AT PLANETARY SCALE', 'FROM SPARK TO PIXEL'],
  ['ORCHESTRATING THE FOUNDATION OF ARTIFICIAL INTELLIGENCE FROM THE EDGE OF THE ATMOSPHERE.', 'A DIGITAL INSPIRATION LAB TURNING PHYSICAL-WORLD SPARKS INTO CREATIVE WORK.'],
  ['INITIATE SYSTEM', 'ENTER THE LAB'],
  ['From digital twin\nto real-world execution,', 'From raw inspiration\nto finished work,'],
  ['AI systems bridge perception, prediction, and autonomous action.', 'We collect sparks, compare outcomes, and keep experimenting.'],
]);
function replaceBrandCopy(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const value = node.nodeValue;
    const replacement = brandCopy.get(value.trim()) || (value.includes('INITIATE SYSTEM') ? value.replaceAll('INITIATE SYSTEM', 'ENTER THE LAB') : null);
    if (replacement) node.nodeValue = replacement;
  }
}
replaceBrandCopy(document.body);
new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    if (mutation.type === 'characterData') {
      const value = mutation.target.nodeValue;
      const replacement = brandCopy.get(value.trim()) || (value.includes('INITIATE SYSTEM') ? value.replaceAll('INITIATE SYSTEM', 'ENTER THE LAB') : null);
      if (replacement) mutation.target.nodeValue = replacement;
    } else {
      for (const node of mutation.addedNodes) if (node.nodeType === Node.ELEMENT_NODE) replaceBrandCopy(node);
    }
  }
}).observe(document.body, { childList: true, characterData: true, subtree: true });

// The index and all citations remain available without JavaScript.
const search = document.querySelector('#search');
const statusLine = document.querySelector('#result-count');
// Make CoT-RAG and CoT RAG, or chain-of-thought and chain of thought, equivalent.
function normalize(text) {
  return text.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_\u2010-\u2015]+/g, ' ').replace(/\s+/g, ' ').trim();
}
const groups = Array.from(document.querySelectorAll('.pubgroup'), group => {
  const records = Array.from(group.querySelectorAll('.citation'), item => {
    const urls = Array.from(item.querySelectorAll('a'), a => a.href);
    const content = normalize([group.querySelector('h2').textContent, item.textContent,
      item.dataset.keywords, ...urls].join(' '));
    return {item, content};
  });
  return {group, records, jump:document.querySelector('.catalog a[href="#' + group.id + '"]')};
});
function filter() {
  const terms = normalize(search.value).split(' ');
  let total = 0;
  for (const {group, records, jump} of groups) {
    let count = 0;
    for (const {item, content} of records) {
      item.hidden = !terms.every(t => content.includes(t));
      if (!item.hidden) count++;
    }
    group.hidden = count === 0;
    jump.hidden = group.hidden;
    jump.querySelector('span').textContent = count;
    total += count;
  }
  statusLine.textContent = total ? total + (total === 1 ? ' record' : ' records') : 'No matches. Try another author, topic or year.';
}
function revealRecord() {
  const record = document.getElementById(location.hash.slice(1));
  if (record && (record.hidden || record.closest('.pubgroup')?.hidden)) {
    search.value = '';
    filter();
    record.scrollIntoView();
  }
}
document.querySelector('.paper-tools').hidden = false;
search.addEventListener('input', filter);
window.addEventListener('hashchange', revealRecord);
window.addEventListener('pageshow', () => { filter(); revealRecord(); });
filter();

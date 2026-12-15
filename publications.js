// The index and all citations remain available without JavaScript.
const search = document.querySelector('#search');
const statusLine = document.querySelector('#result-count');
const groups = Array.from(document.querySelectorAll('.pubgroup'), group => {
  const records = Array.from(group.querySelectorAll('.citation'), item => {
    const urls = Array.from(item.querySelectorAll('a'), a => a.href);
    const content = [group.querySelector('h2').textContent, item.textContent,
      item.dataset.keywords, ...urls].join(' ').toLowerCase().replace(/\s+/g, ' ');
    return {item, content};
  });
  return {group, records, jump:document.querySelector('.catalog a[href="#' + group.id + '"]')};
});
function filter() {
  const terms = search.value.toLowerCase().trim().split(/\s+/);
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
  if (record?.hidden) {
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

class BookCard extends HTMLElement{
  constructor(book){
    super();
    this.classList.add('book-card');
    this.book = book;
  }

  connectedCallback(){
    if(this._rendered) return;
    this._rendered = true;

    const { title, author, rating, pageCount, review, cover } = this.book;
    const coverSrc = cover ? `./covers/${cover}` : '';
    const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);

    this.innerHTML = `
      <div class="cover-wrapper">
        <div class="cover-inner">
          <div class="cover-face cover-front">
            <img class="cover" src="${coverSrc}" alt="${title} cover">
          </div>
          <div class="cover-face cover-back">
            <p class="review">${review}</p>
          </div>
        </div>
      </div>
      <div class="content">
        <h3 class="title">${title}</h3>
        <p class="author">by ${author}</p>
        <div class="meta">
          <div class="rating" aria-label="${rating} out of 5 stars">${stars}</div>
          <span class="page-count">${pageCount} pages</span>
        </div>
      </div>
    `;

    this.addEventListener('click', () => {
      this.classList.toggle('flipped');
    });
  }
}
customElements.define('book-card', BookCard);

const VIEW = {
  read: {
    heading: "some books i've read",
    subheading: 'and some thoughts',
  },
  tbr: {
    heading: 'to be read',
    subheading: 'books on the list',
  },
};

function getSelectedFields(){
  return [...document.querySelectorAll('input[name="field"]:checked')]
    .map(input => input.value);
}

function bookMatches(book, query, fields){
  if(!query) return true;
  if(fields.length === 0) return false;

  return fields.some((field) => {
    const value = book[field];
    if(value == null) return false;
    return String(value).toLowerCase().includes(query);
  });
}

function sortBooks(books, sortField, sortOrder = 'asc'){
  return [...books].sort((a, b) => {
    let valA = a[sortField];
    let valB = b[sortField];

    let comparison = 0;
    if (typeof valA === 'string' || typeof valB === 'string') {
      valA = valA ? String(valA).toLowerCase() : '';
      valB = valB ? String(valB).toLowerCase() : '';
      comparison = valA.localeCompare(valB);
    } else {
      comparison = (valA ?? 0) - (valB ?? 0);
    }

    return sortOrder === 'desc' ? -comparison : comparison;
  });
}

function renderReadBooks(books){
  const bookSection = document.querySelector('.books-section');
  bookSection.classList.remove('is-list');
  bookSection.replaceChildren();

  for(const book of books){
    bookSection.appendChild(new BookCard(book));
  }
}

function renderTbrBooks(books){
  const bookSection = document.querySelector('.books-section');
  bookSection.classList.add('is-list');
  bookSection.replaceChildren();

  const list = document.createElement('div');
  list.className = 'tbr-list';
  list.setAttribute('role', 'list');
  list.setAttribute('aria-label', 'To be read');

  for(const book of books){
    const row = document.createElement('div');
    row.className = 'tbr-row';
    row.setAttribute('role', 'listitem');
    row.innerHTML = `
      <span class="tbr-cell tbr-title">${book.title}</span>
      <span class="tbr-cell tbr-author">${book.author}</span>
    `;
    list.appendChild(row);
  }

  bookSection.appendChild(list);
}

function filterBooks(books, view){
  const query = document.querySelector('.books-search').value.trim().toLowerCase();
  const fields = getSelectedFields();
  const sortField = document.querySelector('input[name="sort"]:checked').value;
  const sortOrder = document.querySelector('input[name="order"]:checked').value;

  const matchedBooks = books.filter((book) => bookMatches(book, query, fields));

  const booksCount = document.querySelector('.books-count');
  if (matchedBooks.length === books.length){
    booksCount.textContent = `${books.length} books`;
  } else {
    booksCount.textContent = `${matchedBooks.length} of ${books.length} books`;
  }

  const sortedBooks = sortBooks(matchedBooks, sortField, sortOrder);

  if (view === 'tbr') {
    renderTbrBooks(sortedBooks);
  } else {
    renderReadBooks(sortedBooks);
  }
}

function setupDropdownCloseHandler(){
  document.addEventListener('click', event => {
    const dropdowns = document.querySelectorAll('.books-fields, .books-sort, .books-order');
    dropdowns.forEach(dropdown => {
      if (dropdown.hasAttribute('open') && !dropdown.contains(event.target)) {
        dropdown.removeAttribute('open');
      }
    });
  });
}

function setView(view, lists){
  const heading = document.querySelector('.books-heading');
  const subheading = document.querySelector('.books-subheading');
  const viewBtn = document.querySelector('.books-view-btn');
  const currentlyReading = document.querySelector('.currently-reading');
  const copy = VIEW[view];

  heading.textContent = copy.heading;
  subheading.textContent = copy.subheading;
  viewBtn.textContent = view === 'tbr' ? "books i've read" : 'tbr';
  currentlyReading.classList.toggle('is-hidden', view !== 'read');

  filterBooks(lists[view], view);
}

async function loadBooks(){
  setupDropdownCloseHandler();

  const [readResponse, tbrResponse] = await Promise.all([
    fetch('./books.json'),
    fetch('./tbr.json'),
  ]);

  if(!readResponse.ok) throw new Error('Network response was not ok');
  if(!tbrResponse.ok) throw new Error('Failed to load to-be-read list');

  const lists = {
    read: await readResponse.json(),
    tbr: await tbrResponse.json(),
  };

  let currentView = 'read';

  const render = () => filterBooks(lists[currentView], currentView);

  document.querySelector('.books-search').addEventListener('input', render);
  document.querySelector('.books-fields-list').addEventListener('change', render);
  document.querySelector('.books-sort-list').addEventListener('change', render);
  document.querySelector('.books-order-list').addEventListener('change', render);

  document.querySelector('.books-view-btn').addEventListener('click', () => {
    currentView = currentView === 'read' ? 'tbr' : 'read';
    document.querySelector('.books-search').value = '';
    setView(currentView, lists);
  });

  setView(currentView, lists);
}

loadBooks().catch((error) => console.error('Fetch error:', error));

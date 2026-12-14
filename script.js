const TOKEN_KEY = 'token'
const LIMIT = 10

let currPage = 1
let totalPages = null
let hasNextPage = true

const loginView = document.getElementById('login-view')
const appView = document.getElementById('app-view')
const loginForm = document.getElementById('login-form')
const loginError = document.getElementById('login-error')
const userName = document.getElementById('user-name')
const logoutBtn = document.getElementById('logout-btn')

const productsSection = document.getElementById('products')
const buttonPrev = document.getElementById('prev-btn')
const buttonNext = document.getElementById('next-btn')
const pageNum = document.getElementById('page-info')

function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

function decodePayload(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0))
    return JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return null
  }
}

function showLogin() {
  appView.hidden = true
  loginView.hidden = false
}

function showApp(payload) {
  loginView.hidden = true
  appView.hidden = false
  userName.textContent = payload.login
}

function logout() {
  localStorage.removeItem(TOKEN_KEY)
  showLogin()
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault()
  loginError.textContent = ''

  const body = {
    login: loginForm.login.value,
    password: loginForm.password.value,
  }

  try {
    const resp = await fetch('/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (resp.status === 401) {
      loginError.textContent = 'Wrong login or password'
      return
    }
    if (!resp.ok) {
      throw new Error('http error')
    }

    const { token } = await resp.json()
    localStorage.setItem(TOKEN_KEY, token)
    loginForm.reset()
    startApp()
  } catch (error) {
    console.error('login failed:', error)
    loginError.textContent = 'Something went wrong, try again'
  }
})

logoutBtn.addEventListener('click', logout)

async function apiFetch(url) {
  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${getToken()}` },
  })

  if (resp.status === 401) {
    logout()
    throw new Error('unauthorized')
  }
  return resp
}

async function getProducts(page) {
  productsSection.textContent = ''
  try {
    const resp = await apiFetch(`/api/products?page=${page}&limit=${LIMIT}`)
    if (!resp.ok) {
      throw new Error('http error')
    }

    const products = await resp.json()
    products.data.forEach((product) => {
      productsSection.appendChild(createCard(product))
    })

    totalPages = findTotalPages(products)
    hasNextPage = totalPages ? page < totalPages : products.data.length === LIMIT
  } catch (error) {
    if (error.message === 'unauthorized') {
      return
    }
    console.error('failed:', error)
    const errorText = document.createElement('p')
    errorText.textContent = 'products didnt load :('
    productsSection.appendChild(errorText)
    hasNextPage = false
  }
  changeUi()
}

function findTotalPages(body) {
  const meta = body.meta || body.pagination || {}
  const pages = body.totalPages ?? body.total_pages ?? meta.totalPages ?? meta.total_pages ?? meta.last_page
  if (pages) return Number(pages)

  const total = body.total ?? meta.total
  if (total) return Math.ceil(Number(total) / LIMIT)

  return null
}

function createCard(product) {
  const card = document.createElement('article')
  card.classList.add('product')
  if (product.is_featured == 1) {
    card.classList.add('featured')
  }

  const image = document.createElement('div')
  image.classList.add('product-image')
  card.appendChild(image)

  if (product.is_featured == 1) {
    const tag = document.createElement('span')
    tag.classList.add('tag')
    tag.textContent = 'Featured'
    image.appendChild(tag)

    if (product.sale_price != null) {
      const sale = document.createElement('span')
      sale.classList.add('tag', 'tag-sale')
      const salePerc = Math.round(((product.price - product.sale_price) * 100) / product.price)
      sale.textContent = `-${salePerc}%`
      image.appendChild(sale)
    }
  }

  const body = document.createElement('div')
  body.classList.add('product-body')
  card.appendChild(body)

  const title = document.createElement('h2')
  title.classList.add('product-title')
  title.textContent = product.name
  body.appendChild(title)

  const desc = document.createElement('p')
  desc.classList.add('product-desc')
  desc.textContent = product.description
  body.appendChild(desc)

  const meta = document.createElement('p')
  meta.classList.add('product-meta')
  meta.textContent = `★ ${product.rating_average} (${product.rating_count}) · In stock: ${product.stock_quantity}`
  body.appendChild(meta)

  const footer = document.createElement('div')
  footer.classList.add('product-footer')
  body.appendChild(footer)

  const price = document.createElement('p')
  price.classList.add('price')
  if (product.is_featured == 1 && product.sale_price != null) {
    const oldPrice = document.createElement('span')
    oldPrice.classList.add('old-price')
    oldPrice.textContent = product.price
    price.appendChild(oldPrice)

    const newPrice = document.createElement('span')
    newPrice.classList.add('sale')
    newPrice.textContent = product.sale_price
    price.appendChild(newPrice)
  } else {
    price.textContent = product.price
  }
  footer.appendChild(price)

  const button = document.createElement('button')
  button.classList.add('btn', 'btn-primary', 'btn-sm')
  button.type = 'button'
  button.textContent = 'Add to cart'
  footer.appendChild(button)

  return card
}

buttonPrev.addEventListener('click', () => {
  if (currPage > 1) {
    currPage--
    getProducts(currPage)
  }
})

buttonNext.addEventListener('click', () => {
  if (hasNextPage) {
    currPage++
    getProducts(currPage)
  }
})

function changeUi() {
  pageNum.textContent = totalPages ? `Page ${currPage} of ${totalPages}` : `Page ${currPage}`
  buttonPrev.disabled = currPage === 1
  buttonNext.disabled = !hasNextPage
}

function startApp() {
  const token = getToken()
  const payload = token && decodePayload(token)

  if (!payload) {
    localStorage.removeItem(TOKEN_KEY)
    showLogin()
    return
  }

  showApp(payload)
  currPage = 1
  getProducts(currPage)
}

document.addEventListener('DOMContentLoaded', startApp)
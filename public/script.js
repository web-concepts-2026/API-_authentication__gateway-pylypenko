const LIMIT =10; 
const productListElem=document.getElementById('products');
const statusElem=document.getElementById('status');
const [prevBtn, nextBtn]=document.querySelectorAll('#pagination .btn');
const pageInfoElem=document.querySelector('#pagination .page-info')
let currentPage=1;
let totalPages=1;
const TOKEN_KEY = 'token';
const loginSection = document.getElementById('login');
const loginForm = document.getElementById('login-form');
const loginInput = document.getElementById('login-input');
const passwordInput = document.getElementById('password-input');
const loginErrorElem = document.getElementById('login-error');
const appSection = document.getElementById('app');
const userBox = document.getElementById('user-box');
const userNameElem = document.getElementById('user-name');
const logoutBtn = document.getElementById('logout-btn');

async function getProducts(pageNumber =1, pageLimit = LIMIT){
  const url =`/api/products?page=${pageNumber}&limit=${pageLimit}`;
  const resp=await fetch(url,{
    headers:{Authorization: `Bearer ${localStorage.getItem(TOKEN_KEY)}` }
  });
  if(resp.status===401){
   logout();
    throw new Error(`Session expired, please sign in again`);
  }
  if(!resp.ok){
    throw new Error(`Failed to fetch the products (status ${resp.status})`);
  }
  const {data,pagination}= await resp.json();
  return {data, pagination};
}
function formatMoney(price){
  return price.toLocaleString('en-US', {style:'currency', currency:'USD'});
}
function createElem(tag, className, text){
  const elem=document.createElement(tag);
  if(className){
    elem.className=className;
  }
if(text!==undefined){
  elem.textContent=text;
}
return elem;
}

function createProductElem(product){
  const featured=product.is_featured===1;
  const inStock =product.stock_quantity>0;
  const onSale=product.sale_price!==null && product.sale_price<product.price;
  const productElem=createElem('article', 'product');
  if(featured){
    productElem.classList.add('featured');}
    if(!inStock){
      productElem.classList.add('out-of-stock');
    }
    const imageElem=createElem('div', 'product-image');
    if(featured){
    imageElem.appendChild(createElem('span', 'tag', 'Featured'));}
    if(onSale){
      const percent=Math.round((1-product.sale_price/product.price)*100);
      imageElem.appendChild(createElem('span', 'tag tag-sale', `-${percent}%`));
    }
    if(!inStock){
      imageElem.appendChild(createElem('span', 'tag tag-muted', 'Sold out'));
    }
    const bodyElem=createElem('div', 'product-body');
    const nameElem=createElem('h2', 'product-title', product.name);
    const descElem=createElem('p','product-desc', product.description?? '');
    const stockInf=inStock ? `In stock: ${product.stock_quantity}` :'Out of stock';
    
    const metaElem=createElem('p', 'product-meta',`★ ${product.rating_average} (${product.rating_count}) · ${stockInf}` );
  
const footerElem=createElem('div', 'product-footer');
const priceElem=createElem('p', 'price');
if(onSale){
  priceElem.appendChild(createElem('span','old-price', formatMoney(product.price)));
  priceElem.appendChild(createElem('span','sale', formatMoney(product.sale_price)));
}
else{
  priceElem.textContent=formatMoney(product.price);
}
const addToCartBtn=createElem('button', 'btn btn-primary btn-sm', 'Add to cart');
addToCartBtn.type='button';
addToCartBtn.disabled=!inStock;
footerElem.appendChild(priceElem);
footerElem.appendChild(addToCartBtn);
bodyElem.appendChild(nameElem);
bodyElem.appendChild(descElem);
bodyElem.appendChild(metaElem);
bodyElem.appendChild(footerElem);
productElem.append(imageElem);
productElem.appendChild(bodyElem);
return productElem;
}
function ShowError(message){
  const errorElem=createElem('p','status error',message);
  productListElem.replaceChildren(errorElem);
}
function updatePagination(pagination){
  currentPage=pagination.page;
  totalPages=pagination.totalPages;
  pageInfoElem.textContent=`Page ${currentPage} of ${totalPages}`;
  prevBtn.disabled=!pagination.hasPrev;
  nextBtn.disabled=!pagination.hasNext;
  }
  async function loadProducts(pageNumber=currentPage){
    prevBtn.disabled=true;
    nextBtn.disabled=true;
    statusElem.classList.remove('error');
    statusElem.textContent='Loading products...';
    try{
      const{data:products, pagination}=await getProducts(pageNumber);

      const fragment=new DocumentFragment();
      for(const product of products){
        const productElem=createProductElem(product);
        fragment.appendChild(productElem);
      }
      productListElem.replaceChildren(fragment);

      updatePagination(pagination);
      statusElem.textContent='';
    }
    catch(error){
      ShowError(error.message);
      statusElem.textContent='';
      prevBtn.disabled=currentPage<=1;
      nextBtn.disabled=currentPage>=totalPages;
    }
  }
  async function onPrevBtnClicked(){
    if(currentPage<=1){
      return;}

    await loadProducts(currentPage-1);
  }
  async function onNextBtnClicked(){
    if(currentPage>=totalPages){
      return;}

    await loadProducts(currentPage+1);
  }
  function decodeToken(token){
    try{
      const body = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
       return JSON.parse(atob(body));

    }
    catch{
      return null;
    }
  }
  function showLogin(){
    loginSection.hidden=false;
    appSection.hidden=true;
    userBox.hidden=true; 
  }
  function logout(){
    localStorage.removeItem(TOKEN_KEY);
    showLogin();
  }
  function startApp(){
    const token =localStorage.getItem(TOKEN_KEY);
    const payload= token ? decodeToken(token) : null;
    if(!payload){
      logout();
      return; 
    }
    loginSection.hidden=true;
    appSection.hidden=false;
    userBox.hidden=false;
    userNameElem.textContent= payload.login; 
    loadProducts(1);
  }
  async function onLoginSubmit(event){
    event.preventDefault();
    loginErrorElem.textContent = '';
    const resp = await fetch('/auth', {
      method: 'POST', 
      headers:{'Content-Type': 'application/json'},
      body: JSON.stringify({login: loginInput.value, password: passwordInput.value})
    });
    if(!resp.ok){
      loginErrorElem.textContent='Wrong login or password';
      return;
    }
    const  {token} = await resp.json();
    localStorage.setItem(TOKEN_KEY, token);
    passwordInput.value='';
    startApp();
  }
  function init(){
    prevBtn.addEventListener('click', onPrevBtnClicked);
    nextBtn.addEventListener('click', onNextBtnClicked);
    loginForm.addEventListener('submit', onLoginSubmit);
    logoutBtn.addEventListener('click', logout);
  }
  function main(){
    init();
    startApp();
  }
  main();


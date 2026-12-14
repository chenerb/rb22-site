export function configureLanguage(englishTitle,onChange){
  const languageButton=document.querySelector('#language');
  const chineseTitle=document.title;
  let language='zh-CN';
  const translations=[];
  for(const [key,attribute] of [['en',null],['en-label','aria-label'],['en-alt','alt'],['en-title','title']]){
    for(const element of document.querySelectorAll('[data-'+key+']')){
      translations.push({element,attribute,english:element.getAttribute('data-'+key),
        chinese:attribute?element.getAttribute(attribute):element.textContent});
    }
  }
  function renderLanguage(next){
    language=next;
    const english=language==='en';
    document.documentElement.lang=language;
    document.title=english?englishTitle:chineseTitle;
    for(const item of translations){
      const text=english?item.english:item.chinese;
      if(item.attribute)item.element.setAttribute(item.attribute,text);
      else item.element.textContent=text;
    }
    languageButton.textContent=english?'中文':'English';
    languageButton.lang=english?'zh-CN':'en';
    languageButton.setAttribute('aria-label',english?'切换到中文':'Switch to English');
    onChange(language);
  }
  function restorePreference(){
    let next=language;
    try{next=localStorage.getItem('driver-language')==='en'?'en':'zh-CN'}catch{}
    renderLanguage(next);
  }
  restorePreference();
  window.addEventListener('pageshow',event=>{if(event.persisted)restorePreference()});
  window.addEventListener('storage',event=>{if(event.key==='driver-language'||event.key===null)restorePreference()});
  languageButton.addEventListener('click',()=>{
    renderLanguage(language==='en'?'zh-CN':'en');
    try{localStorage.setItem('driver-language',language)}catch{}
  });
}

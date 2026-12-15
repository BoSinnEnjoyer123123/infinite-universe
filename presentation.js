"use strict";
(() => {
  const chapters = [
    ["hero", "Начало"], ["journey", "Шкала расстояний"],
    ["relativity", "Гравитация"], ["light", "Свет из прошлого"],
    ["horizon", "Граница видимого"], ["patterns", "Узоры"],
    ["sequence", "Бесконечность"], ["coin", "Вероятность"],
    ["quantum", "Два сценария"], ["copies", "Точная копия"],
    ["matrix", "Сбои в матрице"], ["test", "Тест"],
    ["finale", "Вывод"], ["sources", "Источники"]
  ];
  const menu = document.createElement("details");
  menu.className = "chapters";
  menu.innerHTML = '<summary aria-label="Оглавление"><span aria-hidden="true">☰</span> <b>Главы</b></summary><nav aria-label="Главы проекта"></nav>';
  const list = menu.querySelector("nav");
  const links = chapters.map(([id, title], index) => {
    const target = document.getElementById(id+"-title").closest("section,footer");
    target.id ||= id;
    target.tabIndex = -1;
    const link = document.createElement("a");
    link.href = "#"+target.id;
    link.textContent = title;
    link.dataset.number = String(index+1).padStart(2,"0");
    link.onclick = () => {
      menu.open = false;
      target.focus({preventScroll:true});
    };
    list.append(link);
    return {link,target};
  });
  document.body.prepend(menu);
  menu.addEventListener("focusout", event => {
    if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
  });
  document.addEventListener("pointerdown", e => {
    if (!menu.contains(e.target)) menu.open = false;
  });
  document.addEventListener("keydown", e => {
    if (e.key==="Escape" && menu.open) {
      menu.open=false;
      menu.querySelector("summary").focus();
    }
  });
  let active;
  function highlight(){
    const atEnd = scrollY+innerHeight >= document.documentElement.scrollHeight-2;
    const current = atEnd ? links.at(-1) : links.filter(item => !item.target.hidden && item.target.getBoundingClientRect().top <= innerHeight*.35).at(-1);
    if (!current || current === active) return;
    active?.link.removeAttribute("aria-current");
    current.link.setAttribute("aria-current","location");
    active = current;
  }
  window.addEventListener("scroll",highlight,{passive:true});
  menu.ontoggle = () => {
    if (menu.open && active) list.scrollTop = active.link.offsetTop - list.clientHeight/2;
  };
  window.addEventListener("resize",highlight);

  const questions = [
    ["Какой мы видим Андромеду сегодня?", ["Какой она была 8 минут назад", "Какой она была 2,5 миллиона лет назад", "Какой она выглядит прямо сейчас"], 1, "Мы получаем свет, который шёл до Земли около 2,5 миллиона лет."],
    ["Почему на снимке «Креста Эйнштейна» четыре яркие точки?", ["Гравитация галактики отклонила свет одного квазара", "Четыре звезды вспыхнули одновременно", "Телескоп случайно наложил снимки"], 0, "Свет одного источника пришёл с разных направлений. Это гравитационное линзирование."],
    ["Что неизбежно, если заполнить четыре ячейки тремя видами узоров?", ["Первый узор повторится", "Все узоры встретятся", "Какой-то узор повторится"], 2, "Даже если первые три узора разные, для четвёртой ячейки нового вида уже нет."],
    ["Каков шанс хотя бы одного орла за два независимых броска честной монеты?", ["50 %", "75 %", "100 %"], 1, "Только две решки подряд не дают орла. Это один из четырёх равновероятных исходов."],
    ["Что гарантирует бесконечная длина ряда из единиц и двоек?", ["Хотя бы одно число повторяется бесконечно", "Оба числа повторяются бесконечно", "Числа обязательно чередуются"], 0, "Если бы оба числа встречались лишь конечное число раз, ряд закончился бы. При этом двойка может встретиться всего один раз."]
  ];
  const get = id => document.getElementById(id);
  const prompt = get("prompt"), options = get("options"), next = get("next");
  const steps = document.querySelector(".steps");
  let answers = [];
  function show(focus) {
    const i = answers.length;
    const done = i===questions.length;
    get("counter").textContent = done ? "Результат" : "Вопрос "+(i+1)+" из "+questions.length;
    steps.replaceChildren(...questions.map((_,n)=>{
      const dot = document.createElement("i");
      dot.className = n<i ? (answers[n]?"right":"wrong") : n===i?"now":"";
      return dot;
    }));
    options.replaceChildren();
    get("reason").textContent="";
    next.hidden = !done;
    if(done){
      prompt.textContent = "Правильных ответов — "+answers.filter(Boolean).length+" из "+i;
      next.textContent = "Пройти заново";
      next.onclick = () => { answers=[]; show(true); };
    } else {
      const [text, variants, correct, reason] = questions[i];
      prompt.textContent = text;
      variants.forEach((variant,j)=>{
        const choice = document.createElement("button");
        choice.textContent = variant;
        choice.onclick = () => {
          answers.push(j===correct);
          for (const item of options.children) item.disabled=true;
          options.children[correct].className="right";
          if(j!==correct) choice.className="wrong";
          get("reason").textContent=(j===correct?"Верно! ":"Правильный ответ — «"+variants[correct]+"». ")+reason;
          next.textContent = i===questions.length-1 ? "Узнать результат" : "Дальше →";
          next.hidden=false;
          next.onclick=()=>show(true);
          next.focus({preventScroll:true});
          if (next.getBoundingClientRect().bottom > innerHeight - 12) {
            next.scrollIntoView({block:"end", behavior:"instant"});
          }
        };
        options.append(choice);
      });
    }
    if (focus) {
      prompt.focus({preventScroll:true});
      const box = prompt.closest(".quiz").getBoundingClientRect();
      if (box.top < 0 || box.bottom > innerHeight) {
        prompt.closest(".quiz").scrollIntoView({block:"start",behavior:"instant"});
      }
    }
  }
  show(false);
  document.querySelector(".self-test").hidden=false;
  highlight();

  const end = document.querySelector(".finale");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting){
        end.classList.add("arrived");
        observer.disconnect();
      }
    },{rootMargin:"0px 0px -15% 0px"});
    observer.observe(end);
  }
})();

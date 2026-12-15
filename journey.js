"use strict";
(() => {
  const find = selector => document.querySelector(selector);
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const year = 365.25 * 86400;
  // Average or representative light travel times, in seconds.
  const stops = [
    ["Луна", 1.282, "moon", "Когда вы смотрите на Луну, вы видите её такой, какой она была чуть больше секунды назад."],
    ["Солнце", 499, "sun", "Солнечный свет, который падает на вашу парту сейчас, покинул Солнце больше восьми минут назад."],
    ["Нептун", 15000, "neptune", "В зависимости от положения планет свет идёт до Земли от 4 до 4,3 часа. На фото «Вояджера-2» видны белые облака."],
    ["Проксима Центавра", 4.246 * year, "star", "Свет ближайшей к Солнцу звезды шёл к нам больше четырёх лет. Художественная иллюстрация."],
    ["Андромеда", 2500000 * year, "galaxy", "Когда этот свет отправился к нам из соседней галактики, людей современного вида ещё не существовало."]
  ];
  const scale = find("#scale");
  const fly = find("#fly");
  const world = find(".world");
  const canvas = find(".sky canvas");
  const ctx = canvas.getContext("2d");
  const stars = Array.from({length: 460}, () => [Math.random()*Math.PI*2, Math.random(), Math.random()]);
  const first = stops[0][1];
  const factor = Math.log(stops.at(-1)[1]/first);
  const ticks = stops.map(s => Math.round(1000*Math.log(s[1]/first)/factor));
  let frame, position = 0, current = -1;
  const markers = stops.map(([name], i) => {
    const button = document.createElement("button");
    button.textContent = name;
    button.style.left = ticks[i]/10 + "%";
    button.onclick = () => move(ticks[i]);
    find(".markers").append(button);
    return button;
  });
  function draw(value, speed = 0) {
    if (!ctx) return;
    const w = canvas.width, h = canvas.height;
    const x = w * (innerWidth <= 850 ? .5 : .74);
    const y = h * (innerWidth <= 850 ? .5 : .36);
    ctx.clearRect(0,0,w,h);
    const depth = Math.hypot(w,h);
    ctx.lineCap = "round";
    for (const [angle, start, size] of stars) {
      const t = (start + value/410) % 1;
      const r = t*t*depth;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const alpha = Math.min(.95,t*size*2) * (1 - t**12);
      const tail = r * speed * (.06 + size*.14);
      ctx.strokeStyle = "rgba(187,218,255," + alpha + ")";
      ctx.lineWidth = .55 + size*t*2.7;
      ctx.beginPath();
      ctx.moveTo(x + dx*r, y + dy*r);
      ctx.lineTo(x + dx*(r+tail+.25), y + dy*(r+tail+.25));
      ctx.stroke();
    }
  }
  const format = new Intl.NumberFormat("ru", {maximumSignificantDigits:3});
  function render(value, speed = 0) {
    position = value;
    scale.value = value;
    const index = ticks.indexOf(value);
    const sec = index < 0 ? first*Math.exp(factor*value/1000) : stops[index][1];
    const [unit, suffix] = sec >= year ? [year,"лет"] : sec >= 86400 ? [86400,"сут"] : sec >= 3600 ? [3600,"ч"] : sec >= 60 ? [60,"мин"] : [1,"с"];
    const time = index < 0 && sec >= year ? format.format(sec/year)+" г." : index === 1 ? "8 мин 19 с" : index === 3 ? "4,25 года" : index === 4 ? "2,5 млн лет" : format.format(sec/unit)+" "+suffix;
    find(".duration").textContent = "≈ "+time;
    const km = sec*299792.458;
    const [div, name] = km>=1e18 ? [1e18,"· 10¹⁸ км"] : km>=1e15 ? [1e15,"· 10¹⁵ км"] : km>=1e12 ? [1e12,"трлн км"] : km>=1e9 ? [1e9,"млрд км"] : km>=1e6 ? [1e6,"млн км"] : [1,"км"];
    find(".distance").textContent = "≈ "+format.format(km/div)+" "+name;
    if (index !== current) {
      current = index;
      find(".target").textContent = index<0 ? "Время в пути" : stops[index][0]+" → Земля";
      find(".story").textContent = index<0 ? "Столько времени понадобилось бы свету, чтобы преодолеть выбранное расстояние." : stops[index][3];
      markers.forEach((b,i) => b.setAttribute("aria-pressed", i===index));
    }
    const nearest = ticks.reduce((a,b) => Math.abs(b-value)<Math.abs(a-value)?b:a);
    world.className = "world "+stops[ticks.indexOf(nearest)][2];
    const visibility = Math.max(0,1-Math.abs(nearest-value)/42);
    world.style.opacity = visibility;
    world.style.transform = "translate(-50%,-50%) scale("+(.32+.68*visibility)+")";
    scale.setAttribute("aria-valuetext",find(".target").textContent+" "+time);
    find("#back").disabled = value===0;
    find("#forward").disabled = value===1000;
    draw(value, speed);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
    draw(position);
    fly.textContent = "Начать полёт";
  }
  function move(to, tour=false) {
    stop();
    if (motion.matches || position===to) return render(to);
    const from = position;
    const start = performance.now();
    const duration = tour ? 1850 : 1100;
    fly.textContent = "Остановить";
    function step(now) {
      const t = Math.min(1,Math.max(0,(now-start)/duration));
      render(Math.round(from+(to-from)*t*t*(3-2*t)), Math.sin(Math.PI*t));
      if (t<1) frame = requestAnimationFrame(step);
      else if (tour && to<1000) {
        const wait = now+4400;
        function pause(n) {
          if (n>=wait) move(ticks[ticks.indexOf(to)+1],true);
          else frame=requestAnimationFrame(pause);
        }
        frame=requestAnimationFrame(pause);
      } else stop();
    }
    frame=requestAnimationFrame(step);
  }
  scale.oninput = () => { stop(); render(+scale.value); };
  find("#back").onclick = () => move([...ticks].reverse().find(t=>t<position)??0);
  find("#forward").onclick = () => move(ticks.find(t=>t>position)??1000);
  fly.onclick = () => {
    if (frame) return stop();
    render(0);
    move(ticks[1],true);
  };
  motion.onchange = () => {stop(); fly.hidden=motion.matches;};
  fly.hidden = motion.matches;
  find(".voyage").hidden = false;
  find(".note span").hidden = false;
  function resize() {
    canvas.width = canvas.clientWidth*1.5;
    canvas.height = canvas.clientHeight*1.5;
    draw(position);
  }
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(canvas);
  else window.addEventListener("resize",resize);
  render(0);

  const quiz = find(".addition-row--reveal");
  const choices = document.createElement("div");
  choices.className = "choices";
  const feedback = document.createElement("p");
  feedback.setAttribute("role","status");
  const reveal = quiz.querySelectorAll("figcaption,.addition-row__copy,.addition-photo__mark");
  reveal.forEach(el=>el.hidden=true);
  ["Один","Четыре","Пять"].forEach((answer,i)=>{
    const b = document.createElement("button");
    b.textContent = answer;
    b.onclick = () => {
      reveal.forEach(el=>el.hidden=false);
      quiz.querySelector(".addition-photo").classList.add("scene-active");
      for (const button of choices.children) button.setAttribute("aria-pressed",button===b);
      feedback.textContent = i===0 ? "Верно! Это один квазар." : "На самом деле источник один. Посмотрите, как линза повторяет его изображение.";
    };
    choices.append(b);
  });
  quiz.querySelector(".addition-figure").append(choices,feedback);

  const progress = document.createElement("div");
  progress.className="progress";
  document.body.append(progress);
  function scrollProgress(){
    progress.style.transform="scaleX("+scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)+")";
  }
  scrollProgress();
  window.addEventListener("scroll",scrollProgress,{passive:true});
  if ("ResizeObserver" in window) new ResizeObserver(scrollProgress).observe(document.body);
})();

(() => {
  const pattern = document.querySelector(".diagram-patterns");
  const art = pattern.parentElement;
  const figure = art.closest("figure");
  const explanation = document.querySelector("#patterns-title").parentElement;
  const tiles = [...pattern.querySelectorAll(".diagram-pattern-tile")];
  const options = document.createElement("div");
  options.className = "choices";
  const status = document.createElement("p");
  status.className = "feedback";
  status.setAttribute("role","status");
  const slots = document.createElement("div");
  slots.className = "diagram-patterns-grid";
  const names = ["Ромб","Уголки","Лестница"];
  let picks = [];
  function restart(){
    picks = [];
    explanation.lastElementChild.hidden = true;
    options.hidden = false;
    reset.hidden = true;
    slots.replaceChildren();
    for(let i=0;i<4;i++){
      const empty = document.createElement("div");
      empty.className="diagram-pattern-tile";
      empty.textContent=i+1;
      slots.append(empty);
    }
    status.textContent="Выберите узор для каждой ячейки. Попробуйте обойтись без повторов.";
  }
  names.forEach((name,i)=>{
    const button=document.createElement("button");
    button.setAttribute("aria-label",name);
    button.append(tiles[i].cloneNode(true));
    button.onclick=()=>{
      const repeat=picks.indexOf(i);
      const copy=tiles[i].cloneNode(true);
      slots.children[picks.length].replaceWith(copy);
      picks.push(i);
      if(repeat>=0){
        slots.children[repeat].classList.add("match");
        copy.classList.add("match");
        status.textContent="Узор «"+name+"» повторился в ячейках "+(repeat+1)+" и "+picks.length+". Четыре ячейки невозможно заполнить тремя узорами без повтора.";
        options.hidden=true;
        reset.hidden=false;
        explanation.lastElementChild.hidden=false;
        reset.focus({preventScroll:true});
        if (reset.getBoundingClientRect().bottom > innerHeight) {
          status.scrollIntoView({block:"center",behavior:"instant"});
        }
      }else{
        status.textContent=picks.length===3?"Осталась одна ячейка. Какой узор ещё не использован?":"Разных узоров в ряду — "+picks.length+". Выберите следующий.";
      }
    };
    options.append(button);
  });
  const reset=document.createElement("button");
  reset.textContent="Ещё раз";
  reset.onclick=()=>{
    restart();
    options.firstElementChild.focus();
  };
  art.hidden=true;
  figure.querySelector("figcaption").hidden=true;
  explanation.querySelectorAll("p:not(:first-of-type)").forEach(p=>p.hidden=true);
  figure.append(slots,status,options,reset);
  restart();

  const experiment=document.createElement("div");
  experiment.className="experiment";
  experiment.innerHTML='<label for="throws">Число бросков</label> <output id="count"></output><input type="range" min="1" max="10" value="2" id="throws"><p>Шанс хотя бы одного орла <strong></strong></p><button>Бросить монеты</button><p class="feedback" role="status"></p>';
  const input=experiment.querySelector("input");
  const result=experiment.querySelector(".feedback");
  input.oninput=()=>{
    experiment.querySelector("output").textContent=input.value;
    experiment.querySelector("strong").textContent=((1-2**(-input.value))*100).toLocaleString("ru")+" %";
    result.textContent="";
  };
  experiment.querySelector("button").onclick=()=>{
    const tosses=Array.from({length:+input.value},()=>Math.random()<.5?"О":"Р");
    result.textContent=tosses.join(" · ")+" — "+(tosses.includes("О")?"есть орёл":"только решки");
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches) result.animate([{transform:"rotateX(180deg)",opacity:0},{transform:"rotateX(0)",opacity:1}],400);
  };
  input.oninput();
  document.querySelector(".chapter--coin figure").append(experiment);
  const rings=document.querySelector(".addition-photo--rings");
  const clues=rings.parentElement.querySelectorAll(".addition-ring-detail,.addition-ring-histories");
  const show=document.createElement("button");
  show.textContent="Показать отличия";
  clues.forEach(el=>el.hidden=true);
  show.onclick=()=>{
    clues.forEach(el=>el.hidden=false);
    show.hidden=true;
    rings.tabIndex=-1;
    rings.focus({preventScroll:true});
  };
  rings.after(show);
})();

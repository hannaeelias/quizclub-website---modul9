// quizclub website
// alles staat hier, dan moet je niet zoeken
import http from 'http';
import fs from 'fs';
import { getTot, medaille, winnaar, aantalGeslaagden, nietGeslaagd, gemiddelde } from './stats.js';

const SITE_CODE = process.env.SITE_CODE;
if (!SITE_CODE) {
  console.log('SITE_CODE ontbreekt!! zie README');
  process.exit(1);
}

let data = JSON.parse(fs.readFileSync('scores.json', 'utf8'));
console.log('data geladen', data.length);

function leesArchief() {
  let tekst = fs.readFileSync('uitslagen.csv', 'utf8');
  let regels = tekst.split('\n');
  let res = [];
  for (let i = 1; i < regels.length; i++) {
    let d = regels[i].split(',');
    if (d.length < 4) continue;
    res.push({ datum: d[0], naam: d[1], r1: Number(d[2]), r2: Number(d[3]) });
  }
  return res;
}

function kop(titel) {
  return '<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><title>' + titel +
    '</title><link rel="stylesheet" href="/style.css">' +
    '<script>try { document.documentElement.dataset.theme = localStorage.getItem("theme") || "light"; } catch (e) {}</script>' +
    '</head><body>' +
    '<nav><a href="/">Laatste quizavond</a> <a href="/archief">Archief</a>' +
    '<button type="button" id="theme-toggle" aria-label="Schakel donker thema in">Donkere modus</button></nav>' +
    '<script>' +
    'const themeToggle = document.getElementById("theme-toggle");' +
    'function updateThemeButton() {' +
    '  const dark = document.documentElement.dataset.theme === "dark";' +
    '  themeToggle.textContent = dark ? "Lichte modus" : "Donkere modus";' +
    '  themeToggle.setAttribute("aria-label", dark ? "Schakel licht thema in" : "Schakel donker thema in");' +
    '}' +
    'themeToggle.addEventListener("click", function () {' +
    '  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";' +
    '  document.documentElement.dataset.theme = nextTheme;' +
    '  try { localStorage.setItem("theme", nextTheme); } catch (e) {}' +
    '  updateThemeButton();' +
    '});' +
    'updateThemeButton();' +
    '</script>';
}

function voet() {
  return '<footer>Quizclub - alle rechten voorbehouden</footer></body></html>';
}

const server = http.createServer(function (req, res) {
  console.log(req.url);
  let url = new URL(req.url, 'http://localhost');

  if (url.pathname == '/') {
    let html = kop('Quizavond december');
    let w = winnaar(data);
    html += '<h1>Quizavond december</h1>';
    html += '<table><tr><th>Naam</th><th>Ronde 1</th><th>Ronde 2</th><th>Totaal</th><th>Medaille</th></tr>';
    for (let i = 0; i < data.length; i++) {
      let p = data[i];
      let t = getTot(p);
      let kleur = t >= 20 ? 'groen' : 'rood';
      let naam = p === w
        ? '<span class="winner-name"><span class="crown" aria-label="Winnaar">👑</span><span>' + p.naam + '</span></span>'
        : p.naam;
      html += '<tr class="' + kleur + '"><td>' + naam + '</td><td>' + p.r1 + '</td><td>' + p.r2 +
        '</td><td>' + t + '</td><td>' + medaille(t) + '</td></tr>';
    }
    html += '</table>';
    html += '<p class="winnaar">Winnaar: ' + w.naam + ' (' + getTot(w) + ')</p>';
    html += '<p>Geslaagd: ' + aantalGeslaagden(data) + ' van ' + data.length + '</p>';
    html += '<p>Gemiddelde: ' + gemiddelde(data) + '</p>';
    let verliezers = nietGeslaagd(data);
    html += '<aside class="loser-corner" aria-label="Verliezershoek">';
    html += '<h2>Verliezershoek</h2>';
    if (verliezers.length == 0) {
      html += '<p>Niemand - iedereen is geslaagd!</p>';
    } else {
      html += '<ul>';
      for (let i = 0; i < verliezers.length; i++) {
        html += '<li>' + verliezers[i].naam + ' (' + getTot(verliezers[i]) + ')</li>';
      }
      html += '</ul>';
    }
    html += '</aside>';
    // confetti voor de winnaar!!
    html += '<script src="/lib/confetti.js"></script><script>feestregen();</script>';
    html += voet();
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  } else if (url.pathname == '/archief') {
    let arch = leesArchief();
    let spelers = {};
    for (let i = 0; i < arch.length; i++) {
      let r = arch[i];
      if (!spelers[r.naam]) spelers[r.naam] = { avonden: 0, goud: 0 };
      spelers[r.naam].avonden++;
      if (medaille(getTot(r)) == 'goud') spelers[r.naam].goud++;
    }
    let namen = Object.keys(spelers).sort();
    let html = kop('Archief');
    html += '<h1>Archief sinds 2017</h1><table><tr><th>Speler</th><th>Quizavonden</th><th>Goud</th></tr>';
    for (let i = 0; i < namen.length; i++) {
      let n = namen[i];
      html += '<tr><td><a href="/speler?naam=' + n + '">' + n + '</a></td><td>' + spelers[n].avonden +
        '</td><td>' + spelers[n].goud + '</td></tr>';
    }
    html += '</table>' + voet();
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  } else if (url.pathname == '/speler') {
    let naam = url.searchParams.get('naam');
    let arch = leesArchief();
    let html = kop('Speler');
    html += '<h1>Resultaten van ' + naam + '</h1><table><tr><th>Datum</th><th>Ronde 1</th><th>Ronde 2</th><th>Totaal</th></tr>';
    for (let i = 0; i < arch.length; i++) {
      if (arch[i].naam == naam) {
        let t = getTot(arch[i]);
        html += '<tr><td>' + arch[i].datum + '</td><td>' + arch[i].r1 + '</td><td>' + arch[i].r2 + '</td><td>' + t + '</td></tr>';
      }
    }
    html += '</table>' + voet();
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
  } else if (url.pathname == '/admin/publiceer') {
    console.log('publiceren met code ' + SITE_CODE);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(kop('Publiceren') + '<p>Uitslag verstuurd naar de website van de club.</p>' + voet());
  } else if (url.pathname == '/lib/confetti.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript' });
    res.end(fs.readFileSync('lib/confetti.js'));
  } else if (url.pathname == '/style.css') {
    res.writeHead(200, { 'Content-Type': 'text/css' });
    res.end(fs.readFileSync('public/style.css'));
  } else {
    res.writeHead(404);
    res.end('niet gevonden');
  }
});

server.listen(3000);
console.log('server draait, code ' + SITE_CODE);

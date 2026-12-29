# 🔐 Enigma

Działająca Enigma w przeglądarce. Można na niej pisać, zobaczyć, którędy płynie prąd, a na koniec złamać szyfr podobnym sposobem jak bomba Turinga.

### 👉 [Uruchom maszynę](https://kubabgt.github.io/enigma/)

![Maszyna z zapaloną lampką i schemat drogi prądu](img/zrzut.jpg)

## ✨ Co tu jest

- wirniki I–V, bębny B i C, pierścienie i łącznica z kablami
- podwójny krok środkowego wirnika, czyli słynna dziwna cecha oryginału
- rysunek drogi prądu po każdej literze
- szyfrowanie całego tekstu naraz
- łamanie szyfru: 1 054 560 położeń wirników, zwykle w kilka sekund

## 🤓 Jak to działa (w skrócie)

Do złamania szyfru trzeba znać początek wiadomości. Program zgaduje, z czym łącznica łączy najczęstszą literę, i ciągnie z tego kolejne wnioski. Prawie zawsze szybko wychodzi sprzeczność, więc położenie leci do kosza i sprawdzamy następne. Liczy się to równolegle w tle.

Kabli, o których znany początek nic nie mówi, program szuka tak, żeby tekst wyszedł jak najbardziej podobny do polskiego.

**Czego nie umie:** łamacz zakłada pierścienie A A A i to, że znany fragment jest na samym początku.

Maszyna jest sprawdzona w testach na prawdziwym niemieckim meldunku z 1941 roku.

## 📁 Co jest w folderach

| Gdzie | Co tam jest |
| --- | --- |
| `js/enigma.js` | sama maszyna: wirniki, bęben, łącznica |
| `js/lamacz.js` | łamanie szyfru |
| `js/worker.js` | odpala łamacza w tle, żeby strona nie wisiała |
| `js/app.js` | klawiatura, lampki i rysunek prądu |
| `test/` | testy maszyny i łamacza |
| `css/` | wygląd strony |
| `img/` | zrzuty do tego README |
| `index.html` | strona, od niej wszystko startuje |

## 🚀 Jak odpalić u siebie

Nic nie trzeba instalować ani budować, wystarczy zwykły serwer plików:

```
python -m http.server
```

i wchodzisz na http://localhost:8000. Testy (potrzebny Node): `npm test`.

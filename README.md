# KettleBell training

Mobilni prototip na bosanskom jeziku za planiranje i praćenje kućnih treninga.

Pokreni `npm ci`, zatim `npm start` uz Node.js 22 ili noviji. Lokalna adresa je http://localhost:3000. Server koristi varijablu `PORT` i podržava provjeru dostupnosti na `/health`.

Postavke i ocjene ostaju u lokalnoj memoriji preglednika. Demo nema korisničke račune, sinhronizaciju ni zaštitu pristupa. Primjeri treninga i animacije služe za provjeru interfejsa. Tehnika izvođenja nije stručno provjerena.

U biblioteci otvori Goblet čučanj ili idi na `/#goblet`. Three.js animacija podržava rotaciju, pauzu, usporavanje i pregled faza. Prikaz mišića je ilustrativan. Ostale vježbe koriste shematski prikaz obrasca pokreta.

## Plan i lične postavke

Ciljevi i fokus podržavaju višestruki izbor. Kada se termini dodiruju, planer zadržava najveći mogući broj međusobno razdvojenih dana snage, a ostale koristi za lagano hodanje. Sedmični raspored uključuje i prijelaz nedjelja–ponedjeljak. Dan snage obuhvata pet obrazaca pokreta. Alternativne vježbe i omiljeni pokreti biraju se unutar istog obrasca. Promjena jedne vježbe ili cijele kombinacije vrijedi za izabrani datum.

Osnova su opće smjernice [ACSM](https://acsm.org/resistance-training-guidelines-update-2026/) i [CDC](https://www.cdc.gov/physical-activity-basics/guidelines/adults.html). Trajanje intervala, lakša četvrta sedmica i reakcija na subjektivnu ocjenu napora dizajn su ove aplikacije. Program ne određuje težinu utega i ne može procijeniti tehniku. Vježbe bez opterećenja dopunjavaju trening kettlebellom.

Plan, dnevnik i samoprocjena spremaju se u localStorage ovog preglednika. Za probu otvori Plan, odaberi više ciljeva i fokusa, zatim provjeri raspored, zamjene i opciju Vrati. Provjeri i oznake nakon ponovnog učitavanja stranice.

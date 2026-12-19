# KettleBell training

Mobilni prototip na bosanskom jeziku za planiranje i praćenje kućnih treninga.

Pokreni `npm ci`, zatim `npm start` uz Node.js 22 ili noviji. Lokalna adresa je http://localhost:3000. Server koristi varijablu `PORT` i podržava provjeru dostupnosti na `/health`.

Postavke i ocjene ostaju u lokalnoj memoriji preglednika. Demo nema korisničke račune, sinhronizaciju ni zaštitu pristupa. Primjeri treninga i animacije služe za provjeru interfejsa. Tehnika izvođenja nije stručno provjerena.

U biblioteci otvori Goblet čučanj ili idi na `/#goblet`. Three.js animacija podržava rotaciju, pauzu, usporavanje i pregled faza. Prikaz mišića je ilustrativan. Train Along povezuje svih 18 simulacija. Odabrano trajanje od 10 do 90 minuta uključuje zagrijavanje, rad, pauze, promjene strane, opcionalni kardio i smirivanje. Lagani dan traje 10 minuta. Demo od 02:42 ne ulazi u dnevnik.

## Plan i lične postavke

Ciljevi i fokus podržavaju višestruki izbor. Kada se termini dodiruju, planer zadržava najveći mogući broj međusobno razdvojenih dana snage, a ostale koristi za lagano hodanje. Sedmični raspored uključuje i prijelaz nedjelja–ponedjeljak. Dan snage obuhvata pet obrazaca pokreta. Alternativne vježbe i omiljeni pokreti biraju se unutar istog obrasca. Promjena jedne vježbe ili cijele kombinacije vrijedi za izabrani datum.

Osnova su opće smjernice [ACSM](https://acsm.org/resistance-training-guidelines-update-2026/) i [CDC](https://www.cdc.gov/physical-activity-basics/guidelines/adults.html). Trajanje intervala, lakša četvrta sedmica i reakcija na subjektivnu ocjenu napora dizajn su ove aplikacije. Program ne određuje težinu utega i ne može procijeniti tehniku. Vježbe bez opterećenja dopunjavaju trening kettlebellom.

Plan, dnevnik i samoprocjena spremaju se u localStorage ovog preglednika. Za probu otvori Plan, odaberi više ciljeva i fokusa, zatim provjeri raspored, zamjene i opciju Vrati. Provjeri i oznake nakon ponovnog učitavanja stranice.

## Goblet Squat · 3D

Train koristi sportski model, a Muscles i Technique dijele njegovu geometriju s grafitnim materijalom. `public/athlete.json` sadrži devet poza obrađenih u Blenderu 4.3.2, komprimirane koordinate, indekse i maske. Preglednik interpolira poze i računa normale. Oznake mišićnih grupa su shematske.

Osnova je [MakeHuman](https://github.com/makehumancommunity/makehuman/tree/master/makehuman/data), mreža base.obj, default.mhskel, default_weights.mhw i dva morph targeta. Osnovni grafički resursi imaju [CC0 licencu](https://www.makehumancommunity.org/about/license.html). Aplikacija ne koristi MakeHuman programski kod.

Za ponovnu izradu pokreni `python tools/athlete/build.py` uz NumPy, SciPy i Blender na PATH. Skripta preuzima javne izvorne podatke, provjerava kontrolne sume i generira athlete.json i move*.json.

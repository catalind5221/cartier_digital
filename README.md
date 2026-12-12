# Cartier Digital | WebGIS OpenLayers

Dashboard WebGIS interactiv pentru analiza geo-spațială a clădirilor, populației estimate și infrastructurii rutiere dintr-o zonă de studiu din municipiul București, România.

## Context academic

- **Program de studii:** Master GIS, anul II
- **Disciplina:** Aplicații SIG în urbanism și planificare teritorială
- **Activitate:** Seminarul 4.1

Proiectul urmărește integrarea, vizualizarea și interpretarea datelor geografice în contextul analizelor urbane și al planificării teritoriale.

## Funcționalități

- Hartă interactivă OpenStreetMap, cu straturi vectoriale pentru clădiri și drumuri.
- Încărcarea automată a fișierului `cartier_digital.geojson` din directorul principal al proiectului.
- Indicatori statistici: număr de clădiri, număr de drumuri și totalul populației estimate.
- Reprezentarea coropletică a populației estimate pe clădiri, în trei clase determinate prin tercile, cu opacitate de 80%.
- Reprezentarea diferențiată a capacității estimate de trafic în funcție de categoria drumurilor.
- Activarea și dezactivarea straturilor geografice, încadrarea datelor și afișarea coordonatelor geografice.
- Ferestre interactive cu atribute la deplasarea cursorului și la selectarea obiectelor.
- Importul manual al unui alt fișier GeoJSON compatibil.

## Tehnologii utilizate

| Tehnologie | Rol |
| --- | --- |
| HTML5 | Structura interfeței WebGIS |
| CSS3 | Stilizarea și adaptarea interfeței la dimensiunea ecranului |
| JavaScript | Logica aplicației, statistici și interacțiuni |
| OpenLayers | Afișarea și gestionarea straturilor geografice |
| OpenStreetMap | Hartă de bază și sursă de date geografice |
| GeoJSON | Formatul datelor vectoriale publicate |
| R, PostgreSQL și SQLite | Fluxul extern de pregătire și export al datelor |

Aplicația publicată este statică. Nu necesită un server R/Shiny, o conexiune la PostgreSQL sau instalarea Node.js pentru utilizare. Biblioteca OpenLayers este încărcată prin CDN, iar harta de bază necesită acces la internet.

## Structura proiectului

```text
dashboard_urban/
├── index.html              # Interfața aplicației
├── style.css               # Stiluri și aspect vizual
├── main.js                 # Harta, prelucrarea datelor și interacțiunile
├── cartier_digital.geojson  # Date spațiale: clădiri și drumuri
├── .gitignore              # Reguli de excludere Git
└── README.md               # Documentația proiectului
```

Fișierul GeoJSON trebuie să rămână în același director cu `index.html` și `main.js`, inclusiv în repository-ul GitHub. Calea relativă utilizată este `./cartier_digital.geojson`.

## Date și metodologie

Datele sunt furnizate ca un GeoJSON de tip `FeatureCollection`, în sistemul WGS 84 (EPSG:4326). Fluxul de export R reunește clădirile și drumurile și le identifică prin atributul `layer` (`osm_buildings`, respectiv `osm_roads`). OpenLayers reproiectează datele pentru afișare pe hartă.

### Populație estimată

Atributul `nr_locuitori` este utilizat pentru clasificarea clădirilor în trei clase de populație estimată și pentru calculul totalului afișat. Pragurile claselor sunt determinate din tercilele valorilor disponibile. Informațiile reprezintă estimări, nu rezultate oficiale ale unui recensământ.

### Capacitate de trafic

Capacitatea de trafic este estimată pe baza atributului OSM `highway`, conform regulilor din aplicație:

| Categorie rutieră | Capacitate estimată (mașini/oră) |
| --- | ---: |
| `primary` | 2.000 |
| `secondary` | 1.000 |
| `tertiary` | 500 |
| `residential` / `unclassified` | 250 |
| Alte categorii | 50 |

Valorile sunt convenții de modelare utilizate în cadrul proiectului, nu măsurători efective de trafic sau capacități validate prin studii de circulație.

## Rulare locală

Cu Visual Studio Code și extensia Live Server, deschide directorul proiectului și pornește `index.html` prin **Open with Live Server**.

Alternativ, dacă Python 3 este instalat, deschide un terminal în directorul proiectului și execută:

```bash
python -m http.server 3000
```

Accesează [http://localhost:3000](http://localhost:3000). Evită deschiderea directă prin `file://`, deoarece browserul poate bloca încărcarea GeoJSON prin `fetch()`.

## Publicare prin GitHub Pages

1. Creează un repository GitHub (de exemplu, `dashboard_urban`).
2. Încarcă cele șase fișiere din structura proiectului în rădăcina repository-ului, pe ramura `main`.
3. Accesează **Settings → Pages**.
4. La **Build and deployment**, selectează **Deploy from a branch**.
5. Selectează ramura `main` și directorul `/ (root)`, apoi apasă **Save**.
6. După publicare, deschide adresa afișată în secțiunea Pages.

Pentru un repository de proiect cu numele `dashboard_urban`, adresa va avea, în mod obișnuit, forma `https://UTILIZATOR.github.io/dashboard_urban/`, unde `UTILIZATOR` este numele contului GitHub. Aceasta este o adresă exemplificativă, nu un link de publicare deja activ.

## Actualizarea datelor

După un nou export din R, înlocuiește fișierul `cartier_digital.geojson` din repository cu versiunea actualizată și realizează un commit. Nu este necesară modificarea căii din JavaScript dacă numele și poziția fișierului rămân aceleași.

## Surse, atribuire și condiții de utilizare

- Date și hartă de bază: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- Bibliotecă de cartografie web: [OpenLayers](https://openlayers.org/).
- Datele preluate din OpenStreetMap sunt supuse condițiilor [ODbL](https://opendatacommons.org/licenses/odbl/1-0/), după caz. Pentru datele derivate sau provenite din alte surse, se vor respecta și condițiile de utilizare aplicabile acestora.

Proiectul are scop academic și demonstrativ. Nu este stabilită aici o licență pentru codul propriu al aplicației. Înainte de publicarea datelor, trebuie verificate drepturile de redistribuire și absența atributelor confidențiale sau cu caracter personal. Indicatorii prezentați nu înlocuiesc datele oficiale sau studiile de specialitate.

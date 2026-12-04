# SulfurPower DCDA Simulator

Simulateur industriel SCADA et de génie des procédés représentant une **usine complète d'acide sulfurique (procédé Double Contact Double Absorption — DCDA, 2 000 t/j)** couplée à une **usine de traitement d'eau (WTP)**, une **centrale thermique à cycle de Rankine (~28 MWe)**, une **distribution électrique 11 kV / 6,6 kV / 132 kV** et un **poste consommateur haute tension (`SS-200`)**.

---

## Architecture générale de la plateforme

![Architecture intégrée SulfurPower DCDA](docs/svg/01-architecture-globale.svg)

L'application repose sur un moteur de simulation numérique à pas de temps fixe écrit en TypeScript (`src/simulation/`), complètement découplé de l'interface SCADA React (`src/components/`). Toutes les variables procédé, puissances auxiliaires, niveaux de cuves, réactions chimiques, boucles PID et alarmes évoluent dynamiquement en temps réel (vitesse réglable `x1`, `x2`, `x5`, `x10`).

---

## Documentation des modules avec schémas SVG explicatifs

### 1. Module A — Manutention, fusion & filtration du soufre (`sulfur-handling`)

![Module A — Manutention du soufre](docs/svg/02-section-a-soufre.svg)

- **Équipements** : Fondoir à vapeur `TK-102`, réservoir de stockage `TK-101` (2 500 t), filtre à feuilles sous pression `FL-101`, pompes de transfert redondantes `P-101A` / `P-101B` et vanne de régulation `FV-101`.
- **Physique simulée** :
  - Bilan de niveau dynamique sur `TK-101` entre le débit d'appoint du fondoir `TK-102` et le débit injecté au four `FT-101` (`26,95 t/h` nominal).
  - Rhéologie du soufre liquide (`μ(T)`) : solidification en dessous de `119 °C` et polymérisation (transition lambda) au-dessus de `159 °C`, pénalisant fortement la viscosité et la perte de charge `ΔP` du filtre `FL-101`.
  - Fenêtre optimale : `122 – 155 °C` (consigne serpentin `136 °C`).

---

### 2. Module B — Combustion du soufre & séchage d'air (`sulfur-furnace`)

![Module B — Four de combustion du soufre](docs/svg/03-section-b-combustion.svg)

- **Réaction principale** : $\text{S}_{(l)} + \text{O}_{2(g)} \rightarrow \text{SO}_{2(g)}$ ($\Delta H^\circ = -296{,}83\text{ kJ/mol}$, soit $-9\,258\text{ kJ/kg S}$).
- **Équipements** : Filtre d'aspiration `FL-201`, soufflante centrifuge principale `BL-101` (`1,85 MW`), aubage directeur `FV-201` (`FIC-201`), unité de séchage/préchauffage d'air `E-100` (`28 → 92 °C`) et four horizontal réfractaire `R-101`.
- **Variables surveillées** : Température sortie four `TT-101` (`~1 055 °C`), débit d'air sec `FT-201` (`168 kNm³/h`), pression `PT-101` (`34,8 kPa(g)`), analyseurs `AT-101` (`11,2 % vol SO₂`) et `AT-102` (`9,7 % vol O₂`).

---

### 3. Module C — Chaudière de récupération (WHB) & génération vapeur (`whb`, `steam-generation`)

![Module C — Chaudière de récupération et vapeur HP](docs/svg/04-section-c-whb-vapeur.svg)

- **Équipements** : Chaudière à tubes de fumées `E-101` (`1 055 → 420 °C`, `46,8 MWth`), ballon HP `V-201`, dégazeur thermique `V-501` (`105 °C / 1,21 bar(a)`), pompes alimentaires HP `P-201A` / `P-201B`, vanne de niveau 3-éléments `LV-201`, économiseur `E-103` (`19,7 MWth`), surchauffeur `E-102` (`16,3 MWth`) et vanne de décharge/contournement `PV-301`.
- **Physique simulée** :
  - Bilan de masse du ballon : $\frac{dM}{dt} = \dot{m}_{\text{BFW}} - \dot{m}_{\text{vapeur}} - \dot{m}_{\text{purge}}$.
  - Corrélations thermodynamiques calées sur IAPWS-IF97 pour la vapeur surchauffée à `42 bar(g) / 430 °C` (`105,2 t/h`, enthalpie `~3 282 kJ/kg`).

---

### 4. Module D — Convertisseur catalytique DCDA 4 lits (`converter`)

![Module D — Convertisseur catalytique DCDA](docs/svg/05-section-d-convertisseur.svg)

- **Réaction d'équilibre** : $2\text{SO}_{2(g)} + \text{O}_{2(g)} \rightleftharpoons 2\text{SO}_{3(g)}$ ($\Delta H^\circ = -98{,}9\text{ kJ/mol SO}_2$).
- **Équipements** : Convertisseur 3+1 `R-201` (Lits 1–3 au pentoxyde de vanadium $\text{V}_2\text{O}_5$ et Lit 4 promu au césium $\text{Cs}$), refroidissement inter-passes via le surchauffeur `E-102` et les échangeurs gaz-gaz `E-201` (chaud) et `E-202` (froid).
- **Physique simulée** :
  - Constante d'équilibre de Bodenstein : $\ln K_p = \frac{11\,300}{T(\text{K})} - 10{,}68$.
  - Courbe d'amorçage catalytique sigmoïdale (`~385 °C` pour $\text{V}_2\text{O}_5$, `~375 °C` pour le Lit 4 Cs).
  - Extraction intermédiaire du $\text{SO}_3$ après le Lit 3 déplaçant l'équilibre (principe de Le Chatelier) jusqu'à **99,68 % de conversion globale** (`AT-202`).

---

### 5. Module E — Double absorption & dilution d'acide (`absorption`)

![Module E — Système de double absorption](docs/svg/06-section-e-absorption.svg)

- **Réaction** : $\text{SO}_{3(g)} + \text{H}_2\text{O}_{(l)} \rightarrow \text{H}_2\text{SO}_{4(l,\ 98{,}5\%)}$ ($\Delta H^\circ = -132{,}5\text{ kJ/mol}$).
- **Équipements** : Tour d'absorption intermédiaire `T-301` (IPAT, `1 150 m³/h`), tour d'absorption finale `T-302` (FAT, `640 m³/h`), pompes anti-acide `P-301A/B` et `P-302A`, refroidisseurs anodiques `E-301` (`26 MWth`) et `E-302` (`7 MWth`), vannes `FV-401` (`FIC-401`) et `FV-402` (`AIC-301`).
- **Rôle** : Maintenir l'acide circulant au point azéotropique `98,50 wt% H₂SO₄` grâce à l'injection contrôlée d'eau déminéralisée (`FV-402`), maximisant la capture de $\text{SO}_3$ (`99,94 %`) et limitant les rejets cheminée sous `400 ppmv SO₂`.

---

### 6. Module F — Parc de 4 réservoirs & 3 postes de chargement camions-citernes (`acid-storage`)

![Module F — Stockage 4 tanks et 3 postes camions-citernes](docs/svg/07-section-f-stockage-camions.svg)

- **Équipements** :
  - **4 réservoirs API 650** de `3 000 t` chacun (`TK-301`, `TK-302`, `TK-303`, `TK-304`, capacité totale `12 000 t` d'acide à `98,5 wt%`), isolables individuellement avec équilibrage hydraulique automatique sur le collecteur d'aspiration.
  - Pompe de transfert magnétique `P-401A` (`65 kW`, capacité collecteur `150 t/h`).
  - **3 postes de chargement camions-citernes** (`Baie 1` / `XV-401`, `Baie 2` / `XV-402`, `Baie 3` / `XV-403`), chacun délivrant jusqu'à `50 t/h` avec indicateur animé sur camion-citerne.

---

### 7. Module Traitement d'eau & Tour aéroréfrigérante (`water-treatment`)

![Module Traitement d'eau et Tour CT-501](docs/svg/08-traitement-eau.svg)

- **Chaîne Eau Déminéralisée (DM)** : Clarificateur & filtre bicouche `TK-601` (`FT-601`), pompe haute pression `P-601A` (`14,8 bar`), osmose inverse 2 passes `RO-601` (taux de conversion `75 %`), polisseur à lits mélangés `MB-601` (`AT-601 : 0,14 µS/cm`), réservoir de stockage `TK-602` (`LT-601`) et pompes d'envoi `P-602A/B`.
- **Alimentation des unités** : L'eau DM produite alimente en continu l'appoint du dégazeur `V-501` (compensation des purges chaudière) et la vanne `FV-402` (dilution de l'acide dans `T-301`).
- **Boucle Eau de Refroidissement (CW)** : Tour aéroréfrigérante ventilée `CT-501` (`TT-602` piloté par la charge thermique condenseur + refroidisseurs d'acide et par la température humide ambiante), avec appoint d'eau clarifiée et purge de déconcentration.

---

### 8. Module Cycle de Rankine — Turbine, Alternateur & Condenseur (`turbine-generator`)

![Module Cycle Rankine — Turbine et Condenseur](docs/svg/09-cycle-rankine-turbine.svg)

- **Équipements** : Vanne régulatrice d'admission `TV-101` (`SIC-501`), turbine à condensation multi-étagée `ST-101` (`3 000 RPM`), alternateur synchrone `GEN-101` (`38 MVA / 11 kV / 50 Hz / 27,85 MWe`), condenseur de surface sous vide `CN-101` (`0,080 bar(a)`, `54,1 MWth`) et pompes CW `CW-101A/B` (`4 950 m³/h`).
- **Modèle thermodynamique** : Chute enthalpique isentropique $\Delta h_s$ calée sur le diagramme de Mollier ($P_{\text{adm}}, T_{\text{adm}} \rightarrow P_{\text{cond}}$), couplée à une courbe de rendement de Willans à charge partielle : $P_{\text{élec}} = \dot{m}_{\text{vapeur}} \cdot \Delta h_s \cdot \eta_{\text{turb}} \cdot \eta_{\text{gén}}$.

---

### 9. Module Distribution électrique & Poste consommateur `SS-200` (`electrical`, `substation`)

![Module Distribution électrique et Poste SS-200](docs/svg/10-distribution-poste-ss200.svg)

- **Tableau Usine (`11 kV / 6,6 kV / 132 kV`)** :
  - Disjoncteur alternateur `CB-102` (`11 kV`), transformateur élévateur `TR-101` (`40 MVA`, `11/132 kV`), disjoncteur export `CB-101`.
  - Transformateur auxiliaire `TR-102` (`8 MVA`, `11/6,6 kV`) alimentant 3 départs MCC interactifs : `CB-104` (Section Acide `~2 370 kW`), `CB-105` (Vapeur & CW `~1 245 kW`) et `CB-106` (WTP & Utilités `~480 kW`), plus le **groupe électrogène diesel de secours `EDG-101` (`2,5 MW`)** pour l'îlotage ou l'arrêt d'urgence.
- **Poste Électrique d'Utilisation `SS-200` (`132 / 33 / 11 kV`)** :
  - Couplage réseau national `CB-200` (bascule **Raccordé Réseau** ↔ **Micro-réseau Îloté** avec dynamique de fréquence et gestion de surcharge).
  - Transformateurs `TR-201` (`30 MVA`, `132/33 kV`, suivi de température huile `TT-601`), `TR-202` (`20 MVA`, `132/11 kV`), batterie de condensateurs `CAP-201` (`6 MVAr`, correction $\cos\varphi \approx 0{,}96$) et **4 départs clients pilotables** (`CB-201` Usine d'engrais phosphatés, `CB-202` Électrolyse & dessalement, `CB-203` Réseau portuaire & municipal, `CB-204` BESS & banc de charge).

---

### 10. Module Contrôle-commande, Instrumentation, Alarmes & Rapports (`instrumentation`, `pid-control`, `alarms`, `trends`, `reports`, `energy-balance`)

![Module Contrôle-commande, PID et Alarmes](docs/svg/11-controle-scada-pid.svg)

- **7 Boucles PID industrielles ISA** (`TIC-101`, `FIC-201`, `LIC-201`, `PIC-301`, `SIC-501`, `FIC-401`, `AIC-301`) : paramètres `SP`, `Kp`, `Ti`, `Td` modifiables en direct, mode `AUTO / MANUAL`, anti-emballement intégral (anti-windup) et transfert sans à-coup.
- **39 Transmetteurs ISA** (`TT`, `PT`, `PDT`, `FT`, `LT`, `AT`, `ST`, `VT`, `WT`, `IT`, `ET`) avec mini-tendances temps réel et seuils `LO-LO / LO / HI / HI-HI`.
- **Console d'alarmes ISA-18.2** : priorités `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`, acquittement individuel ou groupé et journal horodaté.
- **Mode Entraînement (8 pannes injectables)** : déclenchement pompes `P-101A`, `P-201A`, `P-301A`, pompage soufflante `BL-101`, empoisonnement catalyseur `R-201`, encrassement condenseur `CN-101`, colmatage membranes `RO-601` et surcharge huile `TR-201`.
- **Historien, Bilan Énergétique & Exports** : enregistreur multi-courbes (jusqu'à 6 plumes simultanées), diagramme de Sankey du premier principe et export direct des rapports d'exploitation en **CSV** et **PDF** (`jsPDF`).

---

## Les 18 écrans SCADA disponibles

| Code | Écran | Domaine |
| --- | --- | --- |
| `01` | **Plant Overview** | Synoptique général intégré (DCDA, WTP, Rankine, Électrique & `SS-200`) |
| `02` | **Sulfur Handling** | Section A — Fondoir, stockage, filtre & pompes soufre liquide |
| `03` | **Sulfur Furnace** | Section B — Filtre air, soufflante, préchauffeur & four $\text{S} + \text{O}_2 \rightarrow \text{SO}_2$ |
| `04` | **Waste Heat Boiler** | Section C — Chaudière `E-101`, ballon `V-201` & récupération thermique |
| `05` | **Catalytic Converter** | Section D — Convertisseur 4 lits `R-201` & échangeurs inter-passes |
| `06` | **Absorption System** | Section E — Tours `T-301` IPAT / `T-302` FAT, refroidisseurs & dilution |
| `07` | **Acid Storage** | Section F — 4 réservoirs `TK-301..304` & 3 baies camions-citernes `XV-401..403` |
| `08` | **Water Treatment** | Clarificateur `TK-601`, RO `RO-601`, DM `MB-601`/`TK-602` & tour `CT-501` |
| `09` | **Steam Generation** | Dégazeur `V-501`, pompes BFW, économiseur, ballon & surchauffeur |
| `10` | **Turbine & Generator** | Turbine `ST-101`, alternateur `GEN-101`, condenseur `CN-101` & pompes CW |
| `11` | **Electrical Distribution** | Jeu de barres `11 kV`, MCC `6,6 kV` (`CB-104..106`), `EDG-101` & export `132 kV` |
| `12` | **Power Substation** | Poste `SS-200` (`132 / 33 / 11 kV`), `TR-201/202`, `CAP-201` & 4 départs |
| `13` | **Instrumentation** | Répertoire des 39 capteurs ISA, limites d'alarme & sparklines |
| `14` | **PID Control** | Réglage complet des 7 boucles PID (`AUTO / MANUAL`, `Kp/Ti/Td`) |
| `15` | **Alarm Management** | Console d'alarmes ISA-18.2, filtrage & historique |
| `16` | **Historical Trends** | Enregistreur multi-plumes temps réel & statistiques min/moy/max |
| `17` | **Production Reports** | Bilans poste, soufre, vapeur & export CSV / PDF |
| `18` | **Energy Balance** | Bilan enthalpique du 1er principe, Sankey & hypothèses de modélisation |

---

## Base de dimensionnement nominale (100 % de charge)

| Paramètre | Valeur nominale | Unité |
| --- | --- | --- |
| Capacité $\text{H}_2\text{SO}_4$ (base 98,5 wt%) | `2 001,6` (`83,4`) | t/j (t/h) |
| Parc de stockage acide (`TK-301` à `TK-304`) | `4 × 3 000` (`12 000`) | t |
| Postes camions-citernes (`XV-401` à `XV-403`) | `3 × 50` max (`78,0` nom.) | t/h |
| Débit soufre liquide (`FT-101`) | `26,95` (`646,8`) | t/h (t/j) |
| Air sec de combustion (`FT-201`) | `168,0` | kNm³/h |
| Température sortie four (`TT-101`) | `1 055` | °C |
| Conversion globale $\text{SO}_2$ (3+1 DCDA) | `99,68` | % |
| Vapeur HP (`PT-301` / `TT-202` / `FT-301`) | `42,0` / `430` / `105,2` | bar(g) / °C / t/h |
| Puissance brute alternateur (`WT-501`) | `27,85` | MWe |
| Auxiliaires usine (`6,6 kV`) / Export net | `~4,1` / `~23,8` | MWe |
| Eau déminéralisée (`RO-601` / `AT-601`) | `20,5` / `0,14` | m³/h / µS/cm |
| Vide condenseur (`PT-501`) | `0,080` | bar(a) |

---

## Installation et commandes

```bash
npm install
npm run dev       # Lance le serveur Vite sur http://localhost:3000
npm run lint      # Vérification TypeScript (tsc --noEmit)
npm run build     # Compilation production dans dist/
npm run preview   # Prévisualisation du build production
```

## Structure du projet

```text
docs/
└── svg/                         # 11 schémas SVG explicatifs par module
src/
├── types/simulation.ts          # Modèles TypeScript (PV, équipements, instruments, PID)
├── simulation/
│   ├── constants.ts             # Constantes physico-chimiques, corrélations & docs
│   ├── pid.ts                   # Régulateur PID discret ISA avec anti-windup
│   ├── initialState.ts          # État nominal calibré (2 000 t/j, 28 MWe, WTP, SS-200)
│   ├── engine.ts                # Solveur couplé pas à pas & moteur d'alarmes ISA-18.2
│   └── store.tsx                # Store React centralisé et boucle temps réel
├── utils/
│   ├── exportReports.ts         # Générateurs d'export CSV et PDF (jsPDF)
│   └── format.ts                # Formatage numérique tabulaire et horloge
└── components/
    ├── layout/                  # Sidebar, TopBar, AlarmBanner, EquipmentFaceplate, TrainingFaultBar
    ├── svg/                     # ScadaPrimitives, PlantOverviewPFD, SectionDiagrams, EnergySankeySVG
    └── screens/                 # Les 18 écrans SCADA interactifs
```

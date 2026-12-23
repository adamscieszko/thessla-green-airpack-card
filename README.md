# Thessla Green AirPack Card

Animowany schemat rekuperatora Thessla Green AirPack dla dashboardów Home Assistant.

> Projekt nieoficjalny, niezwiązany z firmą Thessla Green.

![Podgląd karty](images/podglad.png)

- Przepływ powietrza i obroty wentylatorów zgodne z odczytami
- Kolory kanałów zależne od temperatury
- Stany: bypass, FPX, wymiana filtrów, usterka, postój
- Osobny układ na telefon, jasny i ciemny motyw
- Konfiguracja w edytorze wizualnym

## Instalacja przez HACS

1. HACS → ⋮ → **Niestandardowe repozytoria**.
2. Wklej adres tego repozytorium i wybierz typ **Dashboard**.
3. Znajdź **Thessla Green AirPack Card**, pobierz i odśwież przeglądarkę.

## Instalacja ręczna

Skopiuj `dist/thessla-green-airpack-card.js` do `/config/www/` i dodaj zasób
`/local/thessla-green-airpack-card.js` jako moduł JavaScript.

## Encje z Modbus

Karta czyta encje, które już są w Home Assistant, i sama nie łączy się z rekuperatorem.
Jeśli ich nie masz, użyj gotowego pakietu [`examples/rekuperator.yaml`](examples/rekuperator.yaml):

1. Włącz pakiety w `configuration.yaml`:

   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```

2. Skopiuj plik do `/config/packages/rekuperator.yaml`.
3. Ustaw `host`, `port` i `slave`. Dla konwertera przesyłającego surowe ramki RTU zmień `type: tcp` na `type: rtuovertcp`.
4. Zamień `320` na maksymalny strumień swojego modelu w m³/h.
5. Sprawdź konfigurację i uruchom Home Assistant ponownie.

Adresy rejestrów sprawdzono na jednym urządzeniu. Przed użyciem porównaj je z dokumentacją Modbus swojego modelu,
bo pakiet może też zapisywać do rekuperatora: włączać go i wyłączać oraz zmieniać wydajność.

## Konfiguracja

Dodaj kartę **Rekuperator – schemat** z listy kart albo użyj YAML:

```yaml
type: custom:thessla-green-airpack-card
grid_options:
  columns: full
```

| Opcja | Domyślnie | Opis |
| --- | --- | --- |
| `animacje` | `true` | Ruch powietrza i wentylatorów |
| `szacuj_wyrzutnie` | `true` | Temperatura wyrzutni z bilansu ciepła, bez kondensacji |
| `bypass_strumien` | `nawiew` | Strumień omijający wymiennik: `nawiew` lub `wywiew` |
| `odbicie` | `false` | Odbicie lustrzane schematu: czerpnia i wyrzutnia po prawej, wywiew i nawiew po lewej |
| `entities` | patrz niżej | Mapa `klucz: encja`; pominięte klucze mają wartości domyślne |

### Encje

| Klucz | Domyślna encja |
| --- | --- |
| `czerpnia` | `sensor.rekuperator_temperatura_czerpnia` |
| `za_fpx` | `sensor.rekuperator_temperatura_za_fpx` |
| `nawiew` | `sensor.rekuperator_temperatura_nawiew` |
| `wywiew` | `sensor.rekuperator_temperatura_wywiew` |
| `strumien_nawiew` | `sensor.rekuperator_strumien_nawiew` |
| `strumien_wywiew` | `sensor.rekuperator_strumien_wywiew` |
| `went_nawiew` | `sensor.rekuperator_wysterowanie_nawiew` |
| `went_wywiew` | `sensor.rekuperator_wysterowanie_wywiew` |
| `sprawnosc` | `sensor.rekuperator_sprawnosc` |
| `moc` | `sensor.rekuperator_odzyskana_moc` |
| `pcb` | `sensor.rekuperator_temperatura_pcb` |
| `wydajnosc` | `number.rekuperator_wydajnosc` |
| `bypass` | `binary_sensor.rekuperator_silownik_bypassu` |
| `fpx_flaga` | `sensor.rekuperator_fpx_flaga` |
| `fpx_tryb` | `sensor.rekuperator_fpx_tryb` |
| `usterka` | `binary_sensor.rekuperator_usterka` |
| `nie_pracuje` | `binary_sensor.rekuperator_nie_pracuje` |
| `filtry` | `binary_sensor.rekuperator_wymiana_filtrow_wymagana` |

Opis usterki pochodzi z atrybutu `usterki`, a powód postoju z atrybutu `powod` odpowiednich encji.

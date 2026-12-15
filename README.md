# orbital_station — Klient Transmisji na Żywo (`Linux_Shadow_SI_VM`)

Klient transmisji na żywo z serwerem WebSocket (`/ws/live-transmission`) i wsparciem mostka noVNC / RFB dla maszyny wirtualnej `Linux_Shadow_SI_VM` w węźle `orbital_station`.

## Funkcje
- **Transmisja na żywo (WebSocket + noVNC/RFB)**: interaktywny podgląd pulpitu `Linux_Shadow_SI_VM`, przekazywanie myszy i klawiatury, profile jakości (`720p30`, `1080p30`, `1080p60`, `1440p30`), kontrola zasilania VM oraz wykres telemetrii w czasie rzeczywistym.
- **Konsola VM**: zsynchronizowana konsola szeregowa/SSH `root@Linux_Shadow_SI_VM` działająca przez WebSocket.
- **Połączenie i obecność operatorów**: konfiguracja węzła docelowego, trybu transportu (`ws-native` lub zewnętrzny `ws://`/`wss://` noVNC/RFB) oraz lista aktywnych operatorów.
- **Zrzuty ekranu i dziennik zdarzeń**: zapisywanie klatek PNG z transmisji na żywo oraz filtrowalny dziennik synchronizacji i zdarzeń.

## Uruchomienie
```bash
npm install
npm run dev
```

### Ograniczenie dostępu do wyjścia Double VPN

Przed uruchomieniem ustaw w środowisku serwera `SHADOW_VPN_EXIT_IP` na jeden stały adres IPv4 lub IPv6 wyjścia zarezerwowanego dla operatora. Ustaw też losowy `SHADOW_ADMIN_TOKEN` w magazynie sekretów. Uruchom serwer ponownie po każdej zmianie. Bez obu ustawień serwer odrzuca dostęp HTTP i WebSocket, również lokalny.

Filtr porównuje adres bezpośredniego połączenia. Nie potwierdza liczby węzłów VPN ani nie kontroluje ruchu wychodzącego. Wymuś oba węzły na bramie VPN. Zapewnij szyfrowany transport do serwera. Nie używaj współdzielonego adresu wyjściowego ani adresu proxy.

Podgląd AI Studio za pośrednikiem, zewnętrzne webhooki i sondy HTTP spoza wyjścia zostaną zablokowane. W środowisku z proxy zastosuj ograniczenie na zarządzanej bramie przed proxy i odizoluj serwer od bezpośrednich połączeń. Nie wdrażaj tego wariantu bez potwierdzenia, że serwer widzi dedykowany adres klienta.

## Testy i budowanie
```bash
npm test
npm run lint
npm run build
```

## Bezpieczeństwo dostępu zdalnego

Przed udostępnieniem aplikacji ustaw silny, losowy `SHADOW_ADMIN_TOKEN` w Secrets środowiska (nie w repozytorium). Zdalne API, sesja operatora oraz WebSocket wymagają uwierzytelnienia. W przeglądarce użyj formularza logowania. Nie umieszczaj tokenów, historii rozmów ani prywatnych danych w publicznym GitHub. Plik `data/shadow-si-state.json` pozostaje lokalny w synchronizacji zdalnej. Przy konflikcie Git zachowuje kopie i przerywa push; nie używa force. Audyt znanych podatności: `bun audit`. Instalacja: `bun install --frozen-lockfile`.

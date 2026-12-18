# Rehlko

Rehlko-Generatoren (ex-Kohler, Oncue): Status, Batterie, Betriebsstunden

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Rehlko** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration** und melden Sie sich mit E-Mail und Passwort Ihres Rehlko-Kontos an (dem der Rehlko-App, früher Kohler Oncue). Optional ändern Sie das Aktualisierungsintervall (standardmäßig 10 Minuten; die Rehlko-Cloud aktualisiert sich selbst nur alle paar Minuten). Mit **Rehlko-Konto testen** prüfen Sie die Anmeldung. Die Integration liest nur Daten: Sie startet oder stoppt nie einen Generator. Die Verbindung läuft über die Rehlko-Cloud, der Generator muss also in der Rehlko-App online sein.

## Nutzung

Öffnen Sie den Tab **Erkennung**: Jeder Generator Ihres Kontos erscheint als Gerät. Es zeigt Motorstatus und Energiequelle (Netz oder Generator), eine Anzeige _Läuft_, die Last (W und %), die Spannungen von Batterie, Netz und Generator, Motordrehzahl, Öldruck, Temperaturen (in Ihrer Einheit), Betriebs- und Laufstunden sowie die Daten des letzten Laufs, der Wartung und des nächsten Testlaufs. Ein Sensor, den Ihr Modell nicht meldet, bleibt leer.

## Szenen und Dashboards

- **Auslöser**: _Generator gestartet_, _Generator gestoppt_ und _Energiequelle gewechselt_ (zum Beispiel wenn das Haus bei einem Stromausfall vom Netz auf den Generator wechselt). Jeder kann auf einen Generator beschränkt werden und liefert Motorstatus und Energiequelle als Variablen.
- **Aktion**: _Generator aktualisieren_ liest ihn sofort und liefert, ob er läuft, den Motorstatus und die Energiequelle.
- **Widget**: _Generatoren_ zeigt Motorstatus und Energiequelle jedes Generators mit einer Schaltfläche zum Aktualisieren.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder öffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-rehlko/issues).

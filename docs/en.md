# Rehlko

Rehlko generators (formerly Kohler, Oncue): status, fuel, battery, run hours

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Rehlko** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and sign in with the email and password of your Rehlko account (the one of the Rehlko mobile app, formerly Kohler Oncue). Optionally change the refresh interval (10 minutes by default; the Rehlko cloud itself only updates every few minutes). Use **Test the Rehlko account** to check the login. The integration only reads data: it never starts or stops a generator. The connection goes through the Rehlko cloud, so the generator must be online in the Rehlko app.

## Usage

Open the **Discovery** tab: each generator of your account appears as a device. Its features include the engine state and the power source (utility or generator), a _Running_ indicator, the load (W and %), the battery, utility and generator voltages, engine speed, oil pressure, temperatures (shown in your unit), operation and runtime hours, and the last run, maintenance and exercise dates. A sensor your generator model does not report is left empty.

## Scenes and dashboards

- **Triggers**: _Generator started_, _Generator stopped_ and _Power source changed_ (for example when the house switches from the utility to the generator during an outage). Each can be limited to one generator and exposes the engine state and power source as variables.
- **Action**: _Refresh a generator_ reads it now and returns whether it is running, its engine state and its power source.
- **Widget**: _Generators_ shows the engine state and power source of each generator, with a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-rehlko/issues).

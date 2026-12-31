# Square Thermostat Card

A square, wall-thermostat-style card for Home Assistant. It has a draggable target ring, a large read-out in the centre and up to six configurable buttons. Buttons can show state colours, boost countdowns and pop-up menus. **It sets itself up from your thermostat when you add it, and everything can be changed in the visual editor, menus included.**

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFD24A?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/cooper645)

![Preview](images/preview.png)

Tap the centre to see the heating and hot water schedule:

![Next scheduled change in the centre, and the schedule view](images/schedule.png)

- Sets itself up: with [Hive](#hive) you get boost menus, countdowns, schedule and status straight away. Other thermostats get menus for the modes and presets they offer
- Stays square at any width, so it suits phones, tablets and wall panels
- Drag the ring to set the target. You can send the new target straight away, or turn the dial and then confirm with ✓
- Corner buttons change colour with state (for example grey = idle, amber = on, red = boosted) and can show a countdown
- A status pill shows whether the device is connected and how much battery it has left
- Shows the next scheduled change in the centre, and tapping the centre shows the schedule (Now / Next / Later) for heating and hot water
- Shows Hive's holiday mode while one is scheduled or active, and can cancel it
- Menus appear on top of the card face : pick a boost length, ask "Are you sure?" before an action, or run several actions in one tap
- Draws its own face by default, or uses an image you supply
- Plain JavaScript with no build step and no dependencies

## Installation

### Through the Marketplace

1. In Home Assistant, open the **Marketplace** and search for **Square Thermostat Card**.
2. Download it, then refresh your browser.

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=cooper645&repository=square-thermostat-card&category=plugin)

If it doesn't show up in the search, add it by hand: **Marketplace → ⋮ → Custom repositories**, enter `https://github.com/cooper645/square-thermostat-card` and choose the category **Dashboard**.

### Manually
1. Download `square-thermostat-card.js` from the [latest release](https://github.com/cooper645/square-thermostat-card/releases/latest) and copy it to `/config/www/square-thermostat-card/`.
2. Go to **Settings → Dashboards → ⋮ → Resources** and add `/local/square-thermostat-card/square-thermostat-card.js` as a **JavaScript module**.
3. Refresh your browser. In the Companion app, use **Settings → Companion app → Debugging → Reset frontend cache**.

## Adding the card

Edit a dashboard, choose **Add card**, then either pick your thermostat and choose **Square Thermostat Card** from the suggestions, or search for the card by name. The card looks at your thermostat and fills in what it can:

| | What you get |
|---|---|
| **Hive** | Boost menus for heating and hot water, boost countdowns, "back to schedule" and "turn off" menus, the schedule, connection and battery. See [Hive](#hive) |
| **Any other thermostat** | ☰ opens a menu of its modes, and a corner button opens its presets if it has any. Battery, connection and hot water are added when they belong to the same device |

Everything it fills in is normal card config, so you can change any of it. If you pick a different thermostat, the automatic parts follow and anything you changed stays.

**Already using the card?** Nothing changes until you ask. Open the card's editor and press **Set up from Hive** (or **Set up for me**). This replaces the card's current buttons, status and schedule.

### Hive

For the full set of features, use the [**Hive Custom Component**](https://github.com/Pyhass/Hive-Custom-Component). It replaces Home Assistant's built-in Hive integration and adds the sensors this card uses for boost countdowns, the schedule and the connection status.

The built-in Hive integration works too: you still get the boost, schedule and off menus and the battery, but not those three extras. If you install the custom component later, open the card's editor and press **Set up from Hive** to add them.

**Holiday mode:** with version 2026.12.1 or newer of the custom component, a palm tree and the dates appear at the top of the card while a holiday is scheduled or active ("Holiday 3 Jul – 10 Jul", then "Holiday until 10 Jul"). If ☰ opens a menu, as it does after automatic setup, it also gets a **Cancel holiday** button for that time. There's nothing to set up, and it works on cards you already have. Set the dates in the Hive app. To hide it, turn off **Show Hive holiday mode** in the card's editor, under **Schedule**.

The card finds Hive's entities by their internal IDs, so it doesn't matter if you've renamed them.

## Changing it in the visual editor

1. **Entity:** pick your thermostat (any `climate` entity).
2. **Dial behaviour:** choose **Set on release**, or **Turn, then confirm with ✓**. With the second option, nothing is sent until you press ✓, and if you don't press it within the time-out the dial goes back to the current setting. ↶ undoes a turn you haven't confirmed.
3. **Ring colour** and **Ring colour when idle:** pick from the Home Assistant colour list.
4. **Status under the dial:** optional. Pick a connection entity, a battery sensor, or both.
5. **Buttons:** each one has its own section.
   - *Top left and top right:* icon, label (for example "Boost"), resting colour, an entity whose state makes it **active** (with the active colour), an entity that marks it as **boosted** (with the boosted colour), a **countdown** timestamp sensor that shows the time left, and what tapping and holding do.
   - *Bottom row (↶ ☰ ✓):* icon, colour, and what tapping and holding do.
   - *When tapped* is either **Do one thing** (any standard action, including calling a script or service) or **Open a menu**. For a menu, set a title and press **Add** for each button in it. A menu button can run several actions in a row, and you can drag the buttons to reorder them.
6. **Schedule:** optional. Pick sensors that have `Now`, `Next` and `Later` attributes, such as the thermostat and hot water mode sensors from the Hive Custom Component. The centre then shows the next change ("Next 7° at 21:15"), and tapping the centre shows the full Now / Next / Later list.
7. **Advanced:** min, max and step for the ring, the confirm time-out, tap-centre-for-details, and a face image.

A typical heating and hot water setup, for thermostats the card can't fill in by itself:

| Button | Icon | Active when | Boosted when | Countdown | Tap |
|---|---|---|---|---|---|
| Top left | `mdi:water` | your hot water entity | its boost sensor | boost end time | a menu of boost lengths |
| Top right | `mdi:radiator` | the thermostat (`heating`) | its boost sensor | boost end time | a menu of boost lengths |

## Card options (YAML)

Every visual-editor setting is also a YAML option.

| Option | Default | Description |
|---|---|---|
| `entity` | **required** | A `climate` entity |
| `setup` | – | `auto` fills in everything the card can work out from the thermostat. Anything else you write in the config wins over it |
| `name` | – | Small title at the top of the face |
| `dial_mode` | `set` | `set` sends the new target when you let go. `confirm` holds it until you press ✓ (or run any action that uses `$target`, see below) |
| `confirm_timeout` | `20` | In `confirm` mode, how many seconds a held target waits before it is dropped |
| `confirm_hint` | `Tap ✓ to set` | Text shown under a held target |
| `centre_tap` | `more-info`, or `schedule` when a schedule is set | What tapping the centre does: `more-info`, `schedule` or `none` (`true`/`false` also work) |
| `schedule` | – | List of entities with `Now` / `Next` / `Later` attributes (`"18 °C : 17:00 - 21:15"` or `"ON : 06:30 - 08:30"`). Each item is an entity ID or `{entity, name}` |
| `show_next` | `true` | Show the first schedule's next change under the target |
| `show_holiday` | `true` | Hive Custom Component 2026.12.1 or newer: show a scheduled or active holiday, and add **Cancel holiday** to the ☰ menu. While a holiday is active, the next scheduled change is hidden |
| `min` / `max` / `step` | from the entity | Limits of the ring |
| `accent_color` / `idle_color` | amber / bronze | Ring colour while heating and while idle |
| `connection_entity`, `battery_entity` | – | Quick way to show the status pill under the dial |
| `image` | – | Picture to use as the face instead of the drawn one |
| `show_button_icons` | `true`, or `false` with `image` | Hide the bottom-row icons when your image already has them printed |
| `buttons` | see below | Button setup by position |

Colours can be Home Assistant colour names (`red`, `amber`, `grey`, `primary`…) or any CSS colour (`'#e53935'`, `rgba(…)`).

## Buttons

Positions: `top_left`, `top_right`, `left`, `middle`, `right` (the bottom row), and `bottom` (just under the dial). Set a position to `false` to remove it. By default the bottom row shows ↶ ☰ ✓. ☰ opens more-info. In `confirm` mode, ✓ sets the held target and ↶ drops it.

| Option | Description |
|---|---|
| `icon`, `color` | Icon and its resting colour |
| `label` | Small text under a corner icon, for example `Boost`. A running countdown replaces it |
| `entity`, `attribute`, `active_values`, `active_color` | The button turns `active_color` when the entity's state (or attribute) is one of `active_values`. These default to on, heat, heating, active and open |
| `boost_entity`, `boost_color` | The button turns `boost_color` (default red) while this entity is `on`. This takes priority over the active colour |
| `color_rules` | Advanced: a list of `{entity, attribute?, values?, color}`. The first rule that matches wins. `values` defaults to `['on']` |
| `countdown_entity` | A timestamp sensor. While it is in the future, the time left (`46m`, `1h 20m`) shows under the icon |
| `tap_action`, `hold_action` | Standard Home Assistant actions, or `action: menu` (see below). Hold time is 500 ms |
| `status` | Turns the button into a status pill (see below) |
| `mask` | A background colour behind the button, for hiding marks printed on an `image` |

## Menus in YAML

Menus can be built in the visual editor. In YAML they look like this:

```yaml
tap_action:
  action: menu
  title: Boost heating to $target°
  text: Optional message under the title
  close_label: Cancel          # default "Close"
  options:
    - label: 1 hour
      style: primary           # primary | danger
      action:
        action: perform-action
        perform_action: script.heating_boost
        data: { minutes: 60, temperature: $target }
    - label: Everything off
      style: danger
      actions:                 # several actions, run in order
        - { action: perform-action, perform_action: climate.turn_off, target: { entity_id: climate.living_room } }
        - { action: perform-action, perform_action: water_heater.turn_off, target: { entity_id: water_heater.tank } }
```

`$target` anywhere in a button action or a menu is replaced with the target from the ring. That is the held target in `confirm` mode, otherwise the current setpoint.

## Status pill (YAML)

`connection_entity` and `battery_entity` cover most setups. For finer control:

```yaml
buttons:
  bottom:
    tap_action: { action: none }
    status:
      - entity: sensor.thermostat_availability   # green wifi or red wifi-off
        ok_values: [Online]                       # default: on, online, connected, home
      - entity: sensor.thermostat_battery
        type: battery                             # icon follows the level; red at or below `low` (20)
```

The shortest YAML setup is `setup: auto`:

```yaml
type: custom:square-thermostat-card
entity: climate.thermostat
setup: auto
```

## Full YAML example: heating and hot water with boost menus

```yaml
type: custom:square-thermostat-card
entity: climate.thermostat
dial_mode: confirm
confirm_hint: Tap ✓ to boost
centre_tap: false
connection_entity: sensor.thermostat_availability
battery_entity: sensor.thermostat_battery_level
buttons:
  top_left:
    icon: mdi:water
    label: Boost
    color: grey
    entity: binary_sensor.hot_water_on
    active_color: amber
    boost_entity: binary_sensor.hot_water_boost
    countdown_entity: sensor.hot_water_boost_ends
    tap_action:
      action: menu
      title: Boost hot water
      options:
        - label: 30 minutes
          action: { action: perform-action, perform_action: script.hot_water_boost, data: { minutes: 30 } }
        - label: 1 hour
          action: { action: perform-action, perform_action: script.hot_water_boost, data: { minutes: 60 } }
  top_right:
    icon: mdi:radiator
    label: Boost
    color: grey
    entity: climate.thermostat
    attribute: hvac_action
    active_values: [heating]
    active_color: amber
    boost_entity: binary_sensor.heating_boost
    countdown_entity: sensor.heating_boost_ends
  right:
    tap_action:
      action: menu
      title: Boost to $target°
      options:
        - label: 1 hour
          style: primary
          action: { action: perform-action, perform_action: script.heating_boost, data: { minutes: 60, temperature: $target } }
  left:
    tap_action:
      action: menu
      title: Back to schedule?
      close_label: Cancel
      options:
        - label: Confirm
          style: danger
          action: { action: perform-action, perform_action: climate.set_hvac_mode, data: { entity_id: climate.thermostat, hvac_mode: auto } }
```

Many integrations offer their own boost actions. Use those in place of the example scripts.

## How this was made

This card was designed and built by [@cooper645](https://github.com/cooper645) together with [Claude](https://claude.ai), Anthropic's AI assistant. Claude wrote and tested the code, the visual editor and this README to cooper645's design and feedback. Every change was checked on a real Home Assistant setup before release. Issues and pull requests are welcome.

## Support

Free for everyone, with no adverts. If you find it useful, you can [buy me a coffee](https://buymeacoffee.com/cooper645).

## Licence

MIT. This project is not affiliated with or endorsed by any thermostat manufacturer.

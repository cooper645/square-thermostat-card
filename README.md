# Square Thermostat Card

A square, wall-thermostat-style card for Home Assistant. It has a draggable target ring, a large read-out in the centre and up to six configurable buttons. Buttons can show state colours, boost countdowns and pop-up menus. **Everything common can be set up in the visual editor, with no YAML needed.**

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-FFD24A?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/cooper645)

![Preview](images/preview.png)

Tap the centre to see the heating and hot water schedule:

![Next scheduled change in the centre, and the schedule view](images/schedule.png)

- Stays square at any width, so it suits phones, tablets and wall panels
- Drag the ring to set the target. You can send the new target straight away, or turn the dial and then confirm with ✓
- Corner buttons change colour with state (for example grey = idle, amber = on, red = boosted) and can show a countdown
- A status pill shows whether the device is connected and how much battery it has left
- Shows the next scheduled change in the centre, and tapping the centre shows the schedule (Now / Next / Later) for heating and hot water
- Menus appear on top of the card face (YAML): pick a boost length, ask "Are you sure?" before an action, or run several actions in one tap
- Draws its own face by default, or uses an image you supply
- Plain JavaScript with no build step and no dependencies

## Installation

### Through the Marketplace (custom repository)

[![Open your Home Assistant instance and open this repository in the Marketplace.](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=cooper645&repository=square-thermostat-card&category=plugin)

Or add it by hand:
1. In Home Assistant, open **Marketplace → ⋮ → Custom repositories**.
2. Add `https://github.com/cooper645/square-thermostat-card` and choose the category **Dashboard**.
3. Install **Square Thermostat Card**, then refresh your browser.

### Manually
1. Download `square-thermostat-card.js` from the [latest release](https://github.com/cooper645/square-thermostat-card/releases/latest) and copy it to `/config/www/square-thermostat-card/`.
2. Go to **Settings → Dashboards → ⋮ → Resources** and add `/local/square-thermostat-card/square-thermostat-card.js` as a **JavaScript module**.
3. Refresh your browser. In the Companion app, use **Settings → Companion app → Debugging → Reset frontend cache**.

## Setting it up in the visual editor

Edit a dashboard, choose **Add card**, then search for **Square Thermostat Card**.

1. **Entity:** pick your thermostat (any `climate` entity).
2. **Dial behaviour:** choose **Set on release**, or **Turn, then confirm with ✓**. With the second option, nothing is sent until you press ✓, and if you don't press it within the time-out the dial goes back to the current setting. ↶ undoes a turn you haven't confirmed.
3. **Ring colour** and **Ring colour when idle:** pick from the Home Assistant colour list.
4. **Status under the dial:** optional. Pick a connection entity, a battery sensor, or both.
5. **Buttons:** each one has its own section.
   - *Top left and top right:* icon, label (for example "Boost"), resting colour, an entity whose state makes it **active** (with the active colour), an entity that marks it as **boosted** (with the boosted colour), a **countdown** timestamp sensor that shows the time left, and tap and hold actions.
   - *Bottom row (↶ ☰ ✓):* icon, colour, and tap and hold actions. Any standard action works, including calling a script or service.
6. **Schedule:** optional. Pick sensors that have `Now`, `Next` and `Later` attributes, such as the Hive integration's thermostat and hot water mode sensors. The centre then shows the next change ("Next 7° at 21:15"), and tapping the centre shows the full Now / Next / Later list.
7. **Advanced:** min, max and step for the ring, the confirm time-out, tap-centre-for-details, and a face image.

A typical heating and hot water setup:

| Button | Icon | Active when | Boosted when | Countdown | Tap |
|---|---|---|---|---|---|
| Top left | `mdi:water` | your hot water entity | its boost sensor | boost end time | run a hot water boost script |
| Top right | `mdi:radiator` | the thermostat (`heating`) | its boost sensor | boost end time | run a heating boost script |

## Card options (YAML)

Every visual-editor setting is also a YAML option.

| Option | Default | Description |
|---|---|---|
| `entity` | **required** | A `climate` entity |
| `name` | – | Small title at the top of the face |
| `dial_mode` | `set` | `set` sends the new target when you let go. `confirm` holds it until you press ✓ (or run any action that uses `$target`, see below) |
| `confirm_timeout` | `20` | In `confirm` mode, how many seconds a held target waits before it is dropped |
| `confirm_hint` | `Tap ✓ to set` | Text shown under a held target |
| `centre_tap` | `more-info`, or `schedule` when a schedule is set | What tapping the centre does: `more-info`, `schedule` or `none` (`true`/`false` also work) |
| `schedule` | – | List of entities with `Now` / `Next` / `Later` attributes (`"18 °C : 17:00 - 21:15"` or `"ON : 06:30 - 08:30"`). Each item is an entity ID or `{entity, name}` |
| `show_next` | `true` | Show the first schedule's next change under the target |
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

## Menus (YAML)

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

`$target` anywhere in a button action or a menu is replaced with the target from the ring. That is the held target in `confirm` mode, otherwise the current setpoint. Opening a menu-based button in the visual editor leaves its menu unchanged, as long as you don't change that button's tap action.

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

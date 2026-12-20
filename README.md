# Square Thermostat Card

A square, wall-thermostat-style card for Home Assistant. It has a draggable target ring, a large read-out in the centre and up to six configurable buttons. Buttons can show state colours, boost countdowns and pop-up menus.

![Preview](images/preview.png)

- Stays square at any width, so it suits phones, tablets and wall panels
- Drag the ring to set the target. You can send the new target straight away, or hold it until you tap a confirm button
- Corner buttons change colour with state (for example grey = idle, amber = heating, red = boosted) and show a countdown from a timestamp sensor
- Menus appear on top of the card face: pick a boost length, ask "Are you sure?" before an action, or run several actions in one tap
- A status pill shows whether the device is connected and how much battery it has left
- Draws its own face by default, or uses an image you supply
- Plain JavaScript with no build step and no dependencies

## Installation

### Through the Marketplace (custom repository)
1. In Home Assistant, open **Marketplace → ⋮ → Custom repositories**.
2. Add this repository's URL and choose the category **Dashboard**.
3. Install **Square Thermostat Card**, then refresh your browser.

### Manually
1. Copy `dist/square-thermostat-card.js` to `/config/www/square-thermostat-card/`.
2. Go to **Settings → Dashboards → ⋮ → Resources** and add `/local/square-thermostat-card/square-thermostat-card.js` as a **JavaScript module**.
3. Refresh your browser. In the Companion app, use **Settings → Companion app → Debugging → Reset frontend cache**.

## Minimal configuration

```yaml
type: custom:square-thermostat-card
entity: climate.living_room
```

Dragging the ring calls `climate.set_temperature` when you let go.

## Card options

| Option | Default | Description |
|---|---|---|
| `entity` | **required** | A `climate` entity |
| `name` | – | Small title at the top of the face |
| `dial_mode` | `set` | `set` sends the new target when you let go. `confirm` holds the new target until a button runs an action that uses `$target` (see below) |
| `confirm_timeout` | `20` | In `confirm` mode, how many seconds a held target waits before it is dropped |
| `confirm_hint` | `Tap ✓ to boost` | Text shown under a held target |
| `centre_tap` | `true` | Tapping the centre opens the entity's more-info dialog. Set to `false` to turn this off |
| `min` / `max` / `step` | from the entity | Limits of the ring |
| `accent_color` | `#f5a623` | Colour of the ring and the status label |
| `image` | – | Picture to use as the face instead of the drawn one |
| `show_button_icons` | `true`, or `false` with `image` | Hide the bottom-row icons when your image already has them printed |
| `buttons` | see below | Button setup by position |

## Buttons

Positions: `top_left`, `top_right`, `left`, `middle`, `right` (the bottom row), and `bottom` (just under the dial). Set a position to `false` to remove it. By default the bottom row shows ↶ ☰ ✓: ☰ opens more-info, and ↶ and ✓ do nothing until you give them actions.

| Option | Description |
|---|---|
| `icon`, `color` | Icon and its resting colour |
| `label` | Small text under a corner icon, for example `Boost`. A running countdown replaces it |
| `color_rules` | List of `{entity, attribute?, values?, color}`. The first rule that matches sets the colour. `values` defaults to `['on']` |
| `entity`, `attribute`, `active_values`, `active_color` | A simpler single-rule version of `color_rules` |
| `countdown_entity` | A timestamp sensor. While it is in the future, the time left (`46m`, `1h 20m`) shows under the icon |
| `tap_action`, `hold_action` | Standard HA actions, or `action: menu` (see below). Hold time is 500 ms |
| `status` | Turns the button into a status pill (see below) |
| `mask` | A background colour behind the button, for hiding marks printed on an `image` |

## Menus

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
        perform_action: climate.set_temperature
        data: { entity_id: climate.living_room, temperature: $target }
    - label: Everything off
      style: danger
      actions:                 # several actions, run in order
        - { action: perform-action, perform_action: climate.turn_off, target: { entity_id: climate.living_room } }
        - { action: perform-action, perform_action: water_heater.turn_off, target: { entity_id: water_heater.tank } }
```

`$target` anywhere in a button action or a menu is replaced with the target from the ring. That is the held target in `confirm` mode, otherwise the current setpoint.

In `confirm` mode:
- **↶ (left):** if a target is being held, tapping it drops the held target; otherwise its normal action runs.
- **✓ (right):** runs its action, then clears the held target.

You can change either behaviour with `cancel_staged` or `clears_staged` on any button.

## Status pill

```yaml
bottom:
  tap_action: { action: none }
  status:
    - entity: binary_sensor.thermostat_connected   # green wifi or red wifi-off
      ok_values: ['on', 'Online']
    - entity: sensor.thermostat_battery
      type: battery                                 # icon follows the level; red at or below `low` (20)
```

## Full example: heating and hot water with boost

```yaml
type: custom:square-thermostat-card
entity: climate.thermostat
dial_mode: confirm
centre_tap: false
buttons:
  top_left:
    icon: mdi:water
    label: Boost
    color: '#8a8a8a'
    color_rules:
      - { entity: binary_sensor.hot_water_boost, color: '#e53935' }
      - { entity: binary_sensor.hot_water_on, color: '#f5a623' }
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
    color: '#8a8a8a'
    color_rules:
      - { entity: binary_sensor.heating_boost, color: '#e53935' }
      - { entity: climate.thermostat, attribute: hvac_action, values: [heating], color: '#f5a623' }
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
  bottom:
    tap_action: { action: none }
    status:
      - { entity: sensor.thermostat_availability, ok_values: [Online] }
      - { entity: sensor.thermostat_battery_level, type: battery }
```

Many integrations offer their own boost actions. Use those in place of the example scripts.

## Licence

MIT. This project is not affiliated with or endorsed by any thermostat manufacturer.

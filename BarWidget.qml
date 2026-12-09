pragma ComponentBehavior: Bound
import QtQuick
import qs.Commons
import qs.Ui
import "Model.js" as Model

// A single widget shows the idle icon and active readouts in the chosen bar section.
// Left click opens Chime, right click toggles running items, and middle click
// starts a quick timer.
BarWidget {
  id: root
  moduleName: "io.github.nachorodriguezm.chime"

  readonly property var service: bar && bar.shell && typeof bar.shell.serviceFor === "function"
    ? bar.shell.serviceFor(moduleName) : null

  readonly property bool showNextAlarm: Model.toBool(setting("showNextAlarm", true), true)
  readonly property bool hour12: Model.toBool(setting("hour12", false), false)

  readonly property var segments: service ? Model.barSegments({
    nowMs: service.nowMs,
    timers: service.timers,
    stopwatch: service.stopwatch,
    alarms: service.alarms,
    clocks: service.clocks,
    offsets: service.offsets,
    localOffsetMin: service.localOffsetMin,
    hour12: hour12,
    showNextAlarm: showNextAlarm
  }) : []
  readonly property bool ringing: !!service && service.ringing !== null
  readonly property bool idle: segments.length === 0 && !ringing

  // An idle icon remains visible; the shell does not expose indicator hover.
  readonly property bool showsIcon: idle
  readonly property bool revealed: true

  readonly property bool showsRing: ringing && !showsIcon
  readonly property string label: showsRing
    ? Model.ICON_BELL + " " + service.ringTitle
    : (showsIcon ? Model.ICON_CLOCK : Model.barText(segments))
  readonly property var verticalLines: showsRing ? [Model.ICON_BELL] : (showsIcon ? [Model.ICON_CLOCK] : Model.barLines(segments))

  visible: true
  implicitWidth: revealed ? button.implicitWidth : 0
  implicitHeight: button.implicitHeight

  // ---- Panel. Shape contract for shell summon/hide/toggle routing:
  //      Bar.findPanelWidget requires open/close/opened on the widget root.
  readonly property bool opened: panelLoader.item ? panelLoader.item.opened === true : false
  readonly property bool popoutSwitchClosing: panelLoader.item ? panelLoader.item.popoutSwitchClosing === true : false
  readonly property real openPanelIndicatorWidth: button.labelWidth
  readonly property real openPanelIndicatorHeight: Math.max(Style.space(10), Math.round(Style.bar.iconSlot * 0.55))

  function open() {
    if (panelLoader.item) panelLoader.item.open()
  }

  function close() {
    if (panelLoader.item) panelLoader.item.close()
  }

  function toggle() {
    if (panelLoader.item) panelLoader.item.toggle()
  }

  function closeForPopoutSwitch() {
    if (panelLoader.item) panelLoader.item.closeForPopoutSwitch()
  }

  function quickTimer() {
    if (service) service.startTimer(service.quickTimerMinutes * 60 * 1000, "")
  }

  function injectPanel() {
    var target = panelLoader.item
    if (!target) return
    if ("bar" in target) target.bar = root.bar
    if ("settings" in target) target.settings = root.settings
    if ("service" in target) target.service = root.service
    if ("anchorItem" in target) target.anchorItem = button
    if ("hostWidget" in target) target.hostWidget = root
  }

  onBarChanged: injectPanel()
  onSettingsChanged: injectPanel()
  onServiceChanged: injectPanel()


  Loader {
    id: panelLoader
    active: true
    source: Qt.resolvedUrl("Panel.qml")
    visible: false
    onLoaded: {
      root.injectPanel()
      Qt.callLater(root.injectPanel)
    }
  }

  WidgetButton {
    id: button
    anchors.fill: parent
    visible: root.revealed
    bar: root.bar
    text: root.vertical ? "" : root.label
    labelVisible: !root.vertical
    hasVisualContent: root.vertical ? root.verticalLines.length > 0 : text !== ""
    // As a glyph it is indicator-sized in an indicator-sized slot, so it
    // lines up with the hidden indicators it sits among.
    fontSize: root.showsIcon ? Style.font.caption : Style.font.body
    fixedWidth: root.showsIcon && !root.vertical ? Style.bar.statusSlot : -1
    fixedHeight: root.vertical ? root.verticalLines.length * Style.bar.iconSlot : -1
    horizontalMargin: root.showsIcon ? 5 : 8.5
    active: root.showsRing
    dimmed: root.showsIcon
    tooltipText: "Chime"

    onPressed: function(buttonCode) {
      if (root.ringing) {
        root.service.stopRing()
        return
      }
      if (buttonCode === Qt.RightButton) {
        if (root.service) root.service.toggleRunning()
      } else if (buttonCode === Qt.MiddleButton) {
        root.quickTimer()
      } else {
        root.toggle()
      }
    }

    // A vertical bar stacks the icon and the digits, the way the built-in
    // clock does.
    Column {
      visible: root.vertical
      anchors.fill: parent

      Repeater {
        model: root.verticalLines

        OpticalGlyph {
          required property string modelData
          width: button.width
          height: Style.bar.iconSlot
          text: modelData
          fontFamily: button.fontFamily
          fontSize: modelData.length > 3 ? button.fontSize * 0.9 : button.fontSize
          color: button.foreground
        }
      }
    }
  }
}

import AppKit
import Foundation
import RaycastSwiftMacros

// MARK: - Exported function

@raycast
func startReading(wordsJSON: String, wpm: Int) throws -> String {
    guard let data = wordsJSON.data(using: .utf8),
          let words = try? JSONDecoder().decode([String].self, from: data),
          !words.isEmpty
    else {
        throw NSError(domain: "ReadingMachine", code: 1, userInfo: [
            NSLocalizedDescriptionKey: "Invalid or empty word list",
        ])
    }

    let app = NSApplication.shared
    app.setActivationPolicy(.accessory)

    let controller = ReadingOverlayController(words: words, wpm: wpm)
    controller.showWindow()

    app.run()

    return "done"
}

// MARK: - Colors

private enum Colors {
    static let background = NSColor(red: 0xFB / 255, green: 0xFB / 255, blue: 0xFB / 255, alpha: 0.96)
    static let wordText = NSColor(red: 0x1A / 255, green: 0x1A / 255, blue: 0x1A / 255, alpha: 1)
    static let orpHighlight = NSColor(red: 0xC0 / 255, green: 0x4B / 255, blue: 0x2B / 255, alpha: 1)
    static let metaText = NSColor(red: 0xB3 / 255, green: 0xB3 / 255, blue: 0xB3 / 255, alpha: 1)
    static let keyboardHints = NSColor(red: 0xB3 / 255, green: 0xB3 / 255, blue: 0xB3 / 255, alpha: 0.5)
    static let progressTrack = NSColor(red: 0xEB / 255, green: 0xEB / 255, blue: 0xEB / 255, alpha: 1)
    static let progressFill = NSColor(red: 0xC0 / 255, green: 0x4B / 255, blue: 0x2B / 255, alpha: 1)
}

// MARK: - Overlay Controller

private class ReadingOverlayController {
    let words: [String]
    var index: Int = 0
    var wpm: Int
    var playing: Bool = true
    var window: NSWindow?
    var contentView: ReadingContentView?
    var timer: DispatchSourceTimer?

    init(words: [String], wpm: Int) {
        self.words = words
        self.wpm = max(100, min(800, wpm))
    }

    func showWindow() {
        guard let screen = NSScreen.main else { return }

        let visibleFrame = screen.visibleFrame
        let windowWidth = visibleFrame.width * 0.9
        let windowHeight = visibleFrame.height * 0.9
        let originX = visibleFrame.origin.x + (visibleFrame.width - windowWidth) / 2
        let originY = visibleFrame.origin.y + (visibleFrame.height - windowHeight) / 2

        let windowRect = NSRect(x: originX, y: originY, width: windowWidth, height: windowHeight)

        let win = NSWindow(
            contentRect: windowRect,
            styleMask: [.borderless],
            backing: .buffered,
            defer: false
        )
        win.level = .floating
        win.isOpaque = false
        win.backgroundColor = .clear
        win.hasShadow = true
        win.isMovableByWindowBackground = false

        let view = ReadingContentView(frame: win.contentView!.bounds, controller: self)
        view.autoresizingMask = [.width, .height]
        win.contentView = view

        self.window = win
        self.contentView = view

        win.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)

        scheduleTimer()
    }

    // MARK: - Timer

    func scheduleTimer() {
        timer?.cancel()
        timer = nil

        guard playing, index < words.count else {
            if index >= words.count {
                playing = false
                contentView?.needsDisplay = true
            }
            return
        }

        var ms = 60_000.0 / Double(wpm)

        // Ramp: first 10 words start at 60% speed, linearly reaching 100%
        if index < 10 {
            ms /= 0.6 + (0.4 * Double(index)) / 9.0
        }

        // Punctuation pause: 1.5x for words ending in . , ; : —
        let word = words[index]
        if let last = word.unicodeScalars.last {
            let punctuation: Set<Unicode.Scalar> = [".", ",", ";", ":", "\u{2014}"]
            if punctuation.contains(last) {
                ms *= 1.5
            }
        }

        let source = DispatchSource.makeTimerSource(queue: .main)
        source.schedule(deadline: .now() + .milliseconds(Int(ms)))
        source.setEventHandler { [weak self] in
            self?.timerFired()
        }
        source.resume()
        timer = source
    }

    func timerFired() {
        guard playing else { return }

        if index >= words.count - 1 {
            playing = false
            contentView?.needsDisplay = true
            return
        }

        index += 1
        contentView?.needsDisplay = true
        scheduleTimer()
    }

    // MARK: - Controls

    func toggle() {
        if index >= words.count - 1, !playing {
            // Finished — restart
            index = 0
            playing = true
        } else {
            playing.toggle()
        }
        if playing {
            scheduleTimer()
        } else {
            timer?.cancel()
            timer = nil
        }
        contentView?.needsDisplay = true
    }

    func stepForward() {
        playing = false
        timer?.cancel()
        timer = nil
        if index < words.count - 1 {
            index += 1
        }
        contentView?.needsDisplay = true
    }

    func stepBack() {
        playing = false
        timer?.cancel()
        timer = nil
        if index > 0 {
            index -= 1
        }
        contentView?.needsDisplay = true
    }

    func speedUp() {
        wpm = min(800, wpm + 25)
        contentView?.needsDisplay = true
        if playing { scheduleTimer() }
    }

    func slowDown() {
        wpm = max(100, wpm - 25)
        contentView?.needsDisplay = true
        if playing { scheduleTimer() }
    }

    func dismiss() {
        timer?.cancel()
        timer = nil
        window?.orderOut(nil)
        NSApp.stop(nil)
    }
}

// MARK: - Content View

private class ReadingContentView: NSView {
    weak var controller: ReadingOverlayController?

    init(frame: NSRect, controller: ReadingOverlayController) {
        self.controller = controller
        super.init(frame: frame)
        self.wantsLayer = true
        self.layer?.cornerRadius = 12
        self.layer?.masksToBounds = true
    }

    @available(*, unavailable)
    required init?(coder _: NSCoder) {
        fatalError("init(coder:) not implemented")
    }

    override var acceptsFirstResponder: Bool { true }

    override func draw(_ dirtyRect: NSRect) {
        super.draw(dirtyRect)
        guard let controller = controller else { return }

        let bounds = self.bounds

        // Background
        Colors.background.setFill()
        let bgPath = NSBezierPath(roundedRect: bounds, xRadius: 12, yRadius: 12)
        bgPath.fill()

        let word = controller.words[controller.index]
        let windowHeight = bounds.height

        // Font size: 9% of window height, clamped 72–200pt
        let fontSize = max(72, min(200, windowHeight * 0.09))
        let font = NSFont(name: "Times New Roman", size: fontSize) ?? NSFont.systemFont(ofSize: fontSize)

        // ORP calculation: 30% of word length
        let orpIndex = Int(floor(Double(word.count) * 0.3))
        let safeOrpIndex = min(orpIndex, word.count - 1)

        let wordChars = Array(word)
        let beforeORP = String(wordChars[0 ..< safeOrpIndex])
        let orpChar = String(wordChars[safeOrpIndex])
        let afterORP = safeOrpIndex + 1 < wordChars.count ? String(wordChars[(safeOrpIndex + 1)...]) : ""

        // Measure text segments
        let normalAttrs: [NSAttributedString.Key: Any] = [
            .font: font,
            .foregroundColor: Colors.wordText,
        ]
        let orpAttrs: [NSAttributedString.Key: Any] = [
            .font: font,
            .foregroundColor: Colors.orpHighlight,
        ]

        let beforeSize = (beforeORP as NSString).size(withAttributes: normalAttrs)
        let orpSize = (orpChar as NSString).size(withAttributes: orpAttrs)

        // Position: ORP character centered horizontally
        let centerX = bounds.midX
        let orpX = centerX - orpSize.width / 2
        let beforeX = orpX - beforeSize.width
        let afterX = orpX + orpSize.width

        // Vertical position: slightly above center (+5% of height)
        let wordY = bounds.midY + windowHeight * 0.05 - fontSize / 2

        // Draw word segments
        (beforeORP as NSString).draw(at: NSPoint(x: beforeX, y: wordY), withAttributes: normalAttrs)
        (orpChar as NSString).draw(at: NSPoint(x: orpX, y: wordY), withAttributes: orpAttrs)
        (afterORP as NSString).draw(at: NSPoint(x: afterX, y: wordY), withAttributes: normalAttrs)

        // ORP guide tick: 1px wide, 10px tall, red at 30% opacity
        let tickColor = Colors.orpHighlight.withAlphaComponent(0.3)
        tickColor.setFill()
        let tickX = centerX - 0.5
        let tickY = wordY - 20
        NSRect(x: tickX, y: tickY, width: 1, height: 10).fill()

        // Progress bar: 2pt height, 60% width, centered, 40pt from bottom
        let progressWidth = bounds.width * 0.6
        let progressX = (bounds.width - progressWidth) / 2
        let progressY: CGFloat = 40
        let progressHeight: CGFloat = 2

        // Track
        Colors.progressTrack.setFill()
        let trackRect = NSRect(x: progressX, y: progressY, width: progressWidth, height: progressHeight)
        let trackPath = NSBezierPath(roundedRect: trackRect, xRadius: 1, yRadius: 1)
        trackPath.fill()

        // Fill
        let ratio: CGFloat
        if controller.words.count > 1 {
            ratio = CGFloat(controller.index) / CGFloat(controller.words.count - 1)
        } else {
            ratio = 1
        }
        let fillWidth = progressWidth * ratio
        Colors.progressFill.setFill()
        let fillRect = NSRect(x: progressX, y: progressY, width: fillWidth, height: progressHeight)
        let fillPath = NSBezierPath(roundedRect: fillRect, xRadius: 1, yRadius: 1)
        fillPath.fill()

        // Meta text below progress bar
        let metaFont = NSFont(name: "Times New Roman", size: 13) ?? NSFont.systemFont(ofSize: 13)

        // Left: keyboard hints
        let hintAttrs: [NSAttributedString.Key: Any] = [
            .font: metaFont,
            .foregroundColor: Colors.keyboardHints,
        ]
        let hints = "Space: play/pause  \u{2190}\u{2192}: step  \u{2191}\u{2193}: speed  Esc: quit"
        (hints as NSString).draw(at: NSPoint(x: progressX, y: progressY - 24), withAttributes: hintAttrs)

        // Right: status
        let metaAttrs: [NSAttributedString.Key: Any] = [
            .font: metaFont,
            .foregroundColor: Colors.metaText,
        ]
        let icon = controller.playing ? "\u{25B6}" : "\u{23F8}"
        let status = "\(icon)  \(controller.wpm) WPM \u{00B7} \(controller.index + 1) of \(controller.words.count)"
        let statusSize = (status as NSString).size(withAttributes: metaAttrs)
        let statusX = progressX + progressWidth - statusSize.width
        (status as NSString).draw(at: NSPoint(x: statusX, y: progressY - 24), withAttributes: metaAttrs)
    }

    // MARK: - Input

    override func keyDown(with event: NSEvent) {
        guard let controller = controller else { return }

        switch event.keyCode {
        case 49: // Space
            controller.toggle()
        case 124: // Right arrow
            controller.stepForward()
        case 123: // Left arrow
            controller.stepBack()
        case 126: // Up arrow
            controller.speedUp()
        case 125: // Down arrow
            controller.slowDown()
        case 53: // Escape
            controller.dismiss()
        default:
            break
        }
    }

    override func mouseDown(with _: NSEvent) {
        controller?.toggle()
    }
}

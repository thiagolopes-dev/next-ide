// next-ide spelling helper: macOS's own spell checker (NSSpellChecker, the dictionary Safari and
// Notes use), asked one batch of words at a time. Long-lived: one JSON request per stdin line,
//   {"id":1,"words":["nao","casa"]}
// one JSON reply per stdout line, holding only the misspelled words and their guesses:
//   {"id":1,"misspelled":{"nao":["não","ano"]}}
// A word counts as misspelled only when it is wrong in Portuguese AND in English, so the English
// terms people mix into Portuguese prompts (deploy, frontend, commit) are left alone.
import AppKit
import Foundation

let checker = NSSpellChecker.shared
let primary = CommandLine.arguments.firstIndex(of: "--locale").flatMap { i in
  i + 1 < CommandLine.arguments.count ? CommandLine.arguments[i + 1] : nil
} ?? "pt_BR"
let fallback = "en"
let maxGuesses = 5

func isWrong(_ word: String, _ language: String) -> Bool {
  let range = checker.checkSpelling(of: word, startingAt: 0, language: language, wrap: false, inSpellDocumentWithTag: 0, wordCount: nil)
  return range.location != NSNotFound
}

func reply(_ object: [String: Any]) {
  guard let data = try? JSONSerialization.data(withJSONObject: object),
        let line = String(data: data, encoding: .utf8) else { return }
  print(line)
  fflush(stdout)
}

while let line = readLine(strippingNewline: true) {
  guard let data = line.data(using: .utf8),
        let request = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any],
        let id = request["id"] as? Int,
        let words = request["words"] as? [String] else { continue }
  var misspelled: [String: [String]] = [:]
  for word in words where !word.isEmpty {
    guard isWrong(word, primary), isWrong(word, fallback) else { continue }
    let range = NSRange(location: 0, length: (word as NSString).length)
    let guesses = checker.guesses(forWordRange: range, in: word, language: primary, inSpellDocumentWithTag: 0) ?? []
    misspelled[word] = Array(guesses.prefix(maxGuesses))
  }
  reply(["id": id, "misspelled": misspelled])
}

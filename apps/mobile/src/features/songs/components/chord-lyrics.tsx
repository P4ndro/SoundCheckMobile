import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme/theme-context';

type Word = { chord: string; text: string };

/** Splits "[Em]Last stop" into words, attaching each chord to the word it starts on. */
function toWords(line: string): Word[] {
  const words: Word[] = [];
  let chord = '';
  for (const token of line.split(/(\[[^\]]+\]|\s+)/)) {
    if (!token.trim()) continue;
    if (token.startsWith('[')) {
      chord = token.slice(1, -1);
    } else {
      words.push({ chord, text: token });
      chord = '';
    }
  }
  if (chord) words.push({ chord, text: '' });
  return words;
}

type Props = { lyrics: string; showChords: boolean; fontSize: number };

export function ChordLyrics({ lyrics, showChords, fontSize }: Props) {
  const { theme } = useTheme();
  if (!lyrics) return <Text style={{ color: theme.muted }}>No lyrics yet.</Text>;

  return lyrics.split('\n').map((line, lineIndex) => {
    if (line.startsWith('# ')) {
      return (
        <Text key={lineIndex} style={[styles.section, { color: theme.accent }]}>
          {line.slice(2)}
        </Text>
      );
    }
    if (!line.trim()) return <View key={lineIndex} style={styles.gap} />;

    return (
      <View key={lineIndex} style={styles.line}>
        {toWords(line).map((word, wordIndex) => (
          <View key={wordIndex}>
            {showChords && (
              <Text style={[styles.chord, { color: theme.accent, fontSize: fontSize * 0.75 }]}>
                {word.chord || ' '}
              </Text>
            )}
            <Text style={{ color: theme.text, fontSize, lineHeight: fontSize * 1.5 }}>{word.text}</Text>
          </View>
        ))}
      </View>
    );
  });
}

const styles = StyleSheet.create({
  section: { fontSize: 14, fontWeight: '600', marginTop: 8, marginBottom: 4 },
  gap: { height: 16 },
  line: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 6 },
  chord: { fontWeight: '700' },
});

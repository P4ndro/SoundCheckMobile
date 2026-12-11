import { StyleSheet, Text, View } from 'react-native';

export default function SetlistsScreen() {
  return (
    <View style={styles.container}>
      <Text>No setlists yet</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});

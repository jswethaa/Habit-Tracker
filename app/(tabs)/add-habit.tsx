import { DATABASE_ID, databases } from "@/lib/appwrite";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View, ScrollView } from "react-native";
import { ID } from "react-native-appwrite";
import { TextInput, SegmentedButtons, Button, Text, useTheme, Card, Surface, IconButton } from "react-native-paper";
import { MaterialCommunityIcons } from "@expo/vector-icons";

type Frequency = "daily" | "weekly" | "monthly";

const FREQUENCIES = ["daily", "weekly", "monthly"];

export default function AddHabitScreen() {
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [frequency, setFrequency] = useState<Frequency>("daily");
  const [error, setError] = useState<string>("");
  const { user } = useAuth();
  const router = useRouter();
  const theme = useTheme();

  const handleSubmit = async () => {
    if (!user) return;
    try {
      await databases.createDocument(
        DATABASE_ID,
        "habits",
        ID.unique(),
        {
          user_id: user.$id,
          title,
          description,
          frequency,
          streak_count: 0,
          last_completed: new Date().toISOString(),
          created_at: new Date().toISOString(),
        }
      );
      router.back();
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
        return;
      }
      setError("An unexpected error occurred");
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <MaterialCommunityIcons name="plus-circle" size={32} color="#7c4dff" />
        <Text style={styles.headerTitle}>Create New Habit</Text>
        <Text style={styles.headerSubtitle}>Build a better you, one habit at a time</Text>
      </View>
      
      <Surface style={styles.card} elevation={4}>
        <View style={styles.cardContent}>
          <View style={styles.inputContainer}>
            <View style={styles.inputHeader}>
              <MaterialCommunityIcons name="format-title" size={20} color="#7c4dff" />
              <Text style={styles.inputLabel}>Habit Title</Text>
            </View>
            <TextInput
              placeholder="e.g., Morning Exercise, Read Books"
              mode="outlined"
              onChangeText={setTitle}
              value={title}
              style={styles.input}
              theme={{
                colors: {
                  primary: '#7c4dff',
                  outline: '#7c4dff',
                  onSurface: '#1a1a1a',
                  onSurfaceVariant: '#1a1a1a',
                  placeholder: '#999999',
                }
              }}
              textColor="#1a1a1a"
              placeholderTextColor="#999999"
              outlineStyle={styles.inputOutline}
            />
          </View>

          <View style={styles.inputContainer}>
            <View style={styles.inputHeader}>
              <MaterialCommunityIcons name="text" size={20} color="#7c4dff" />
              <Text style={styles.inputLabel}>Description</Text>
            </View>
            <TextInput
              placeholder="Describe your habit and why it matters to you"
              mode="outlined"
              multiline
              numberOfLines={3}
              onChangeText={setDescription}
              value={description}
              style={[styles.input, styles.textArea]}
              theme={{
                colors: {
                  primary: '#7c4dff',
                  outline: '#7c4dff',
                  onSurface: '#1a1a1a',
                  onSurfaceVariant: '#1a1a1a',
                  placeholder: '#999999',
                }
              }}
              textColor="#1a1a1a"
              placeholderTextColor="#999999"
              outlineStyle={styles.inputOutline}
            />
          </View>

          <View style={styles.frequencyContainer}>
            <View style={styles.inputHeader}>
              <MaterialCommunityIcons name="calendar-clock" size={20} color="#7c4dff" />
              <Text style={styles.inputLabel}>How often?</Text>
            </View>
            <SegmentedButtons
              value={frequency}
              onValueChange={(value) => setFrequency(value as Frequency)}
              buttons={FREQUENCIES.map((freq) => ({
                value: freq,
                label: freq.charAt(0).toUpperCase() + freq.slice(1),
                icon: freq === 'daily' ? 'calendar-today' : freq === 'weekly' ? 'calendar-week' : 'calendar-month'
              }))}
              style={styles.segment}
              theme={{
                colors: {
                  secondaryContainer: '#7c4dff',
                  onSecondaryContainer: '#ffffff',
                  outline: '#7c4dff'
                }
              }}
            />
          </View>

          {error && <Text style={styles.error}>{error}</Text>}

          <Button
            mode="contained"
            onPress={handleSubmit}
            disabled={!title || !description}
            style={[styles.submitButton, (!title || !description) && styles.submitButtonDisabled]}
            contentStyle={styles.submitButtonContent}
            labelStyle={styles.submitButtonLabel}
            icon="plus-circle"
          >
            Create Habit
          </Button>
        </View>
      </Surface>
      
      <View style={styles.tipsContainer}>
        <Text style={styles.tipsTitle}>💡 Tips for Success</Text>
        <View style={styles.tipItem}>
          <MaterialCommunityIcons name="check-circle" size={16} color="#4CAF50" />
          <Text style={styles.tipText}>Start small and be consistent</Text>
        </View>
        <View style={styles.tipItem}>
          <MaterialCommunityIcons name="check-circle" size={16} color="#4CAF50" />
          <Text style={styles.tipText}>Link new habits to existing routines</Text>
        </View>
        <View style={styles.tipItem}>
          <MaterialCommunityIcons name="check-circle" size={16} color="#4CAF50" />
          <Text style={styles.tipText}>Track your progress daily</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8f9fa",
  },
  header: {
    alignItems: "center",
    paddingVertical: 32,
    paddingHorizontal: 16,
    backgroundColor: "#ffffff",
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#1a1a1a",
    marginTop: 12,
    textAlign: "center",
  },
  headerSubtitle: {
    fontSize: 16,
    color: "#666666",
    marginTop: 4,
    textAlign: "center",
    fontWeight: "500",
  },
  card: {
    borderRadius: 24,
    backgroundColor: "#ffffff",
    marginHorizontal: 16,
    marginBottom: 24,
  },
  cardContent: {
    padding: 24,
  },
  inputContainer: {
    marginBottom: 24,
  },
  inputHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
    marginLeft: 8,
  },
  input: {
    backgroundColor: "#f8f9fa",
    fontSize: 16,
  },
  inputOutline: {
    borderRadius: 12,
    borderWidth: 2,
  },
  textArea: {
    minHeight: 80,
  },
  frequencyContainer: {
    marginBottom: 32,
  },
  segment: {
    marginTop: 8,
  },
  submitButton: {
    marginTop: 32,
    borderRadius: 16,
    backgroundColor: '#7c4dff',
    elevation: 6,
    shadowColor: '#7c4dff',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#cccccc',
    elevation: 0,
    shadowOpacity: 0,
  },
  submitButtonContent: {
    paddingVertical: 16,
    paddingHorizontal: 32,
  },
  submitButtonLabel: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  error: {
    color: "#d32f2f",
    marginBottom: 16,
    textAlign: "center",
    fontSize: 14,
    fontWeight: "500",
  },
  tipsContainer: {
    marginHorizontal: 16,
    marginBottom: 32,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 20,
    elevation: 2,
  },
  tipsTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 16,
  },
  tipItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  tipText: {
    fontSize: 14,
    color: "#666666",
    marginLeft: 8,
    fontWeight: "500",
  },
});

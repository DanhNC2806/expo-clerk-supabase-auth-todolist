import { useAddTask, useDeleteTask, useTasks, useUpdateTask } from "@/hooks/use-todos";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function TodosTab() {
  const [input, setInput] = useState("");

  const tasksQuery = useTasks();
  const addTaskMutation = useAddTask();
  const updateTaskMutation = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();

  const isRefreshing = useMemo(() => tasksQuery.isFetching && !tasksQuery.isPending, [
    tasksQuery.isFetching,
    tasksQuery.isPending,
  ]);

  const handleAdd = async () => {
    const title = input.trim();
    if (!title) return;

    try {
      await addTaskMutation.mutateAsync(title);
      setInput("");
    } catch {
      Alert.alert("Error", "Failed to add task");
    }
  };

  const handleToggle = async (id: string, is_done: boolean) => {
    try {
      console.log(id, is_done);
      await updateTaskMutation.mutateAsync({ id, is_done: !is_done });
    } catch {
      Alert.alert("Error", "Failed to update task");
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert("Delete", "Delete this task?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteTaskMutation.mutateAsync(id);
          } catch {
            Alert.alert("Error", "Failed to delete task");
          }
        },
      },
    ]);
  };

  if (tasksQuery.isPending) {
    return (
      <SafeAreaView style={{ flex: 1, justifyContent: "center" }}>
        <ActivityIndicator size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={{ padding: 20, flex: 1 }}>
      <Text style={{ fontSize: 18, fontWeight: "700", marginBottom: 12 }}>
        React Query Todos
      </Text>

      <View style={{ flexDirection: "row", marginBottom: 16 }}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="What needs to be done?"
          style={{
            flex: 1,
            borderWidth: 1,
            borderColor: "#ccc",
            borderRadius: 10,
            padding: 12,
            marginRight: 10,
          }}
        />
        <Pressable
          onPress={handleAdd}
          disabled={addTaskMutation.isPending}
          style={{
            backgroundColor: addTaskMutation.isPending ? "#9CC8FF" : "#007AFF",
            paddingHorizontal: 20,
            justifyContent: "center",
            borderRadius: 10,
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "bold" }}>Add</Text>
        </Pressable>
      </View>

      {tasksQuery.error ? (
        <View style={{ marginBottom: 10 }}>
          <Text style={{ color: "red" }}>
            {tasksQuery.error instanceof Error ? tasksQuery.error.message : "Error"}
          </Text>
        </View>
      ) : null}

      <FlatList
        data={tasksQuery.data ?? []}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={tasksQuery.refetch} />
        }
        renderItem={({ item }) => {
          return (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingVertical: 10,
                borderBottomWidth: 1,
                borderBottomColor: "#eee",
                gap: 12,
              }}
            >
              <Pressable onPress={() => handleToggle(item.id, item.is_done)}>
                <Text style={{ fontSize: 18 }}>{item.is_done ? "✅" : "⬜️"}</Text>
              </Pressable>

              <Pressable
                onPress={() => handleToggle(item.id, item.is_done)}
                style={{ flex: 1 }}
              >
                <Text
                  style={{
                    textDecorationLine: item.is_done ? "line-through" : "none",
                    color: item.is_done ? "#888" : "#111",
                  }}
                >
                  {item.title}
                </Text>
              </Pressable>

              <Pressable onPress={() => handleDelete(item.id)}>
                <Text style={{ color: "#ff3b30", fontWeight: "600" }}>Delete</Text>
              </Pressable>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={{ paddingVertical: 30 }}>
            <Text style={{ color: "#666" }}>No todos yet</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

import { useSupabase } from "@/lib/supabase";
import { useUser } from "@clerk/clerk-expo";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

export type Task = {
    id: string;
    title: string;
    is_done: boolean;
    created_at: string;
    user_id: string;
};

const tasksQueryKey = (userId: string | undefined) => ["tasks", userId] as const;

export function useTasks() {
    const { user } = useUser();
    const supabase = useSupabase();
    const queryClient = useQueryClient();

    const query = useQuery({
        queryKey: tasksQueryKey(user?.id),
        enabled: !!user?.id,
        queryFn: async () => {
            if (!user?.id) return [];

            const { data, error } = await supabase
                .from("tasks")
                .select("*")
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            if (error) throw error;
            return (data ?? []) as Task[];
        },
    });

    useEffect(() => {
        if (!user?.id) return;

        const channel = supabase
            .channel(`tasks:user:${user.id}`)
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "tasks",
                    filter: `user_id=eq.${user.id}`,
                },
                () => {
                    queryClient.invalidateQueries({ queryKey: tasksQueryKey(user.id) });
                },
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [queryClient, supabase, user?.id]);

    return query;
}

export const usetasks = useTasks;

export function useAddTask() {
    const { user } = useUser();
    const supabase = useSupabase();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (title: string) => {
            if (!user?.id) throw new Error("Not authenticated");

            const { data, error } = await supabase
                .from("tasks")
                .insert({ title, user_id: user.id })
                .select("*")
                .single();

            if (error) throw error;
            return data as Task;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: tasksQueryKey(user?.id) });
        },
    });
}

export function useUpdateTask() {
    const { user } = useUser();
    const supabase = useSupabase();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (variables: { id: string; is_done: boolean }) => {
            if (!user?.id) throw new Error("Not authenticated");

            const { data, error } = await supabase
                .from("tasks")
                .update({ is_done: variables.is_done })
                .eq("id", variables.id)
                .eq("user_id", user.id)
                .select("*")
                .single();

            if (error) throw error;
            return data as Task;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: tasksQueryKey(user?.id) });
        },
    });
}

export function useDeleteTask() {
    const { user } = useUser();
    const supabase = useSupabase();
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async (id: string) => {
            if (!user?.id) throw new Error("Not authenticated");

            const { error } = await supabase
                .from("tasks")
                .delete()
                .eq("id", id)
                .eq("user_id", user.id);

            if (error) throw error;
            return id;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: tasksQueryKey(user?.id) });
        },
    });
}

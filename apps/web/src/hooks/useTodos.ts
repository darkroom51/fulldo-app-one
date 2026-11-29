import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Todo } from "@fulldo/shared";
import { todosApi } from "../api/todos";

/** Cache key for the todo list. Mutations invalidate it to trigger a refetch. */
export const todosQueryKey = ["todos"] as const;

export function useTodos() {
  return useQuery({ queryKey: todosQueryKey, queryFn: todosApi.list });
}

export function useCreateTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: todosApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: todosQueryKey }),
  });
}

/**
 * Toggling uses an *optimistic update*: the checkbox changes instantly,
 * and is rolled back if the server request fails.
 */
export function useToggleTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (todo: Todo) => todosApi.update(todo.id, { completed: !todo.completed }),

    onMutate: async (todo) => {
      await queryClient.cancelQueries({ queryKey: todosQueryKey });
      const previous = queryClient.getQueryData<Todo[]>(todosQueryKey);
      queryClient.setQueryData<Todo[]>(todosQueryKey, (old = []) =>
        old.map((t) => (t.id === todo.id ? { ...t, completed: !t.completed } : t)),
      );
      return { previous };
    },

    onError: (_error, _todo, context) => {
      queryClient.setQueryData(todosQueryKey, context?.previous);
    },

    onSettled: () => queryClient.invalidateQueries({ queryKey: todosQueryKey }),
  });
}

export function useDeleteTodo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (todo: Todo) => todosApi.remove(todo.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: todosQueryKey }),
  });
}

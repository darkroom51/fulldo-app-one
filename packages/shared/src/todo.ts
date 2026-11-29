import { z } from "zod";

/**
 * Single source of truth for the shape of a todo.
 *
 * The API uses these schemas to validate incoming requests,
 * and the web app uses them to validate forms and API responses.
 */

export const TITLE_MAX_LENGTH = 200;

const title = z
  .string()
  .trim()
  .min(1, "Title is required")
  .max(TITLE_MAX_LENGTH, `Title must be at most ${TITLE_MAX_LENGTH} characters`);

/** A todo as it travels over HTTP (dates are ISO strings in JSON). */
export const TodoSchema = z.object({
  id: z.number().int().positive(),
  title,
  completed: z.boolean(),
  createdAt: z.iso.datetime(),
});

/** Body of `POST /api/todos`. */
export const CreateTodoSchema = z.object({
  title,
});

/** Body of `PATCH /api/todos/:id`. At least one field must be present. */
export const UpdateTodoSchema = z
  .object({
    title: title.optional(),
    completed: z.boolean().optional(),
  })
  .refine((data) => data.title !== undefined || data.completed !== undefined, {
    message: "Provide at least one field to update",
  });

/** Route params containing a todo id, e.g. `/api/todos/42`. */
export const TodoIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export type Todo = z.infer<typeof TodoSchema>;
export type CreateTodoInput = z.infer<typeof CreateTodoSchema>;
export type UpdateTodoInput = z.infer<typeof UpdateTodoSchema>;

/** Error body returned by the API for every non-2xx response. */
export type ApiErrorBody = {
  error: {
    message: string;
    details?: { path: string; message: string }[];
  };
};

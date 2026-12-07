"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import {
  createDefaultCategory,
  deleteDefaultCategory,
  updateDefaultCategory,
} from "./actions";
import { categorySchema, type CategoryInput } from "@/lib/validation/dashboard";

export type CategoryRow = CategoryInput & { id: string };

export default function CategoriesPanel({ initialCategories }: { initialCategories: CategoryRow[] }) {
  const router = useRouter();
  const [message, setMessage] = useState("");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-[#fafafa]">Categories</h2>
          <p className="text-xs text-[#a1a1aa]">Shared income and expense types.</p>
        </div>
        <span className="rounded-md border border-[#27272a] px-2 py-1 text-xs text-[#a1a1aa]">{initialCategories.length}</span>
      </div>

      <CategoryForm
        onError={setMessage}
        onSaved={() => {
          setMessage("Default category added.");
          router.refresh();
        }}
      />
      {message ? <div className="rounded-lg border border-emerald-900/60 bg-emerald-950/35 px-4 py-3 text-[11px] text-emerald-200" role="status">{message}</div> : null}

      <section className="overflow-hidden rounded-lg border border-[#27272a] bg-[#09090b]">
        <div className="border-b border-[#27272a] px-4 py-3">
          <h3 className="text-sm font-medium text-[#fafafa]">Shared categories</h3>
          <p className="text-xs text-[#a1a1aa]">User-created categories stay unchanged.</p>
        </div>
        {initialCategories.length === 0 ? (
          <p className="px-6 py-12 text-center text-[11px] text-[#85868b]">No default categories are configured.</p>
        ) : (
          <div className="divide-y divide-[#27272a]">
            {initialCategories.map((category) => (
              <CategoryItem
                category={category}
                key={category.id}
                onDeleted={() => {
                  setMessage("Default category deleted.");
                  router.refresh();
                }}
                onError={setMessage}
                onSaved={() => {
                  setMessage("Default category updated.");
                  router.refresh();
                }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function CategoryItem({
  category,
  onDeleted,
  onError,
  onSaved,
}: {
  category: CategoryRow;
  onDeleted: () => void;
  onError: (message: string) => void;
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  async function remove() {
    try {
      const result = await deleteDefaultCategory({ id: category.id });
      if (!result.ok) {
        onError(result.error);
        return;
      }
      onDeleted();
    } catch {
      onError("Unable to delete this category. It may still be used by existing transactions.");
    }
  }

  return (
    <div className="px-5 py-4 sm:px-6">
      {editing ? (
        <CategoryForm
          category={category}
          onCancel={() => setEditing(false)}
          onError={onError}
          onSaved={() => {
            setEditing(false);
            onSaved();
          }}
        />
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[11px] font-bold text-white" style={{ backgroundColor: category.color }}>
            {category.name.slice(0, 1).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[11px] font-semibold text-[#e2e2e3]">{category.name}</span>
            <span className="mt-1 block text-[10px] capitalize text-[#85868b]">{category.type} · {category.icon}</span>
          </span>
          <span className="flex items-center gap-2">
            <button className="rounded-md border border-[#3b3c3f] bg-[#202124] px-3 py-2 text-[10px] font-semibold text-[#d3d3d5] hover:bg-[#292a2d]" onClick={() => setEditing(true)} type="button">Edit</button>
            {confirmingDelete ? (
              <>
                <span className="text-[10px] font-medium text-rose-300">Delete?</span>
                <button className="rounded-md bg-rose-900/70 px-3 py-2 text-[10px] font-semibold text-rose-100 hover:bg-rose-800" onClick={() => void remove()} type="button">Confirm</button>
                <button className="rounded-md border border-[#38393c] px-3 py-2 text-[10px] font-semibold text-[#b8b9bc]" onClick={() => setConfirmingDelete(false)} type="button">Cancel</button>
              </>
            ) : (
              <button className="rounded-md border border-rose-900/70 px-3 py-2 text-[10px] font-semibold text-rose-300 hover:bg-rose-950/50" onClick={() => setConfirmingDelete(true)} type="button">Delete</button>
            )}
          </span>
        </div>
      )}
    </div>
  );
}

function CategoryForm({
  category,
  onCancel,
  onError,
  onSaved,
}: {
  category?: CategoryRow;
  onCancel?: () => void;
  onError: (message: string) => void;
  onSaved: () => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CategoryInput>({
    resolver: zodResolver(categorySchema),
    defaultValues: category ?? { name: "", type: "expense", icon: "ellipsis-horizontal-circle-outline", color: "#3B82F6" },
  });

  useEffect(() => {
    if (category) reset(category);
  }, [category, reset]);

  async function submit(values: CategoryInput) {
    try {
      const result = category
        ? await updateDefaultCategory({ id: category.id, ...values })
        : await createDefaultCategory(values);
      if (!result.ok) {
        onError(result.error);
        return;
      }
      if (!category) reset({ name: "", type: "expense", icon: "ellipsis-horizontal-circle-outline", color: "#3B82F6" });
      onSaved();
    } catch {
      onError("Unable to save the category. Check your access and try again.");
    }
  }

  return (
    <form className={`grid gap-3 rounded-xl border p-4 sm:grid-cols-2 xl:grid-cols-[1.2fr_150px_1.2fr_100px_auto] xl:items-end ${category ? "border-[#3c3d40] bg-[#1a1b1d]" : "border-[#333437] bg-[#18191b]"}`} noValidate onSubmit={handleSubmit(submit)}>
      {!category ? (
        <div className="sm:col-span-2 xl:col-span-5">
          <h3 className="text-[12px] font-semibold text-[#ececed]">Add a default category</h3>
          <p className="mt-1 text-[10px] text-[#85868b]">New shared content becomes available to mobile app users.</p>
        </div>
      ) : null}
      <label className="grid gap-1.5 text-[10px] font-semibold text-[#b8b9bc]">
        Category name
        <input {...register("name")} className={inputClass} placeholder="Travel" />
        {errors.name ? <span className="text-[10px] text-rose-300">{errors.name.message}</span> : null}
      </label>
      <label className="grid gap-1.5 text-[10px] font-semibold text-[#b8b9bc]">
        Type
        <select {...register("type")} className={inputClass}><option value="expense">Expense</option><option value="income">Income</option></select>
      </label>
      <label className="grid gap-1.5 text-[10px] font-semibold text-[#b8b9bc]">
        Icon identifier
        <input {...register("icon")} className={inputClass} placeholder="airplane-outline" />
        {errors.icon ? <span className="text-[10px] text-rose-300">Use letters, numbers, and hyphens.</span> : null}
      </label>
      <label className="grid gap-1.5 text-[10px] font-semibold text-[#b8b9bc]">
        Color
        <input {...register("color")} className="h-10 w-full cursor-pointer rounded-lg border border-[#3b3c3f] bg-[#101113] p-1" type="color" />
        {errors.color ? <span className="text-[10px] text-rose-300">Choose a valid color.</span> : null}
      </label>
      <div className="flex items-center gap-2">
        <button className="h-10 rounded-lg bg-[#e6e6e7] px-4 text-[10px] font-semibold text-[#17181a] transition hover:bg-white disabled:opacity-60" disabled={isSubmitting} type="submit">
          {isSubmitting ? "Saving…" : category ? "Save changes" : "Add category"}
        </button>
        {onCancel ? <button className="h-10 rounded-lg border border-[#3b3c3f] bg-[#202124] px-3 text-[10px] font-semibold text-[#c5c6c8] hover:bg-[#292a2d]" onClick={onCancel} type="button">Cancel</button> : null}
      </div>
    </form>
  );
}

const inputClass = "h-10 w-full rounded-lg border border-[#3b3c3f] bg-[#101113] px-3 text-[11px] font-medium text-[#ededee] outline-none transition placeholder:text-[#686a6f] focus:border-[#77797e] focus:ring-2 focus:ring-white/10";

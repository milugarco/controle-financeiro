import Link from "next/link";
import { transactionAction } from "@/modules/transactions/presentation/actions";
import { currentCivilDate } from "@/modules/transactions/domain/financial-input";

type Category = {
  id: string;
  name: string;
  type: "INCOME" | "EXPENSE";
  isActive: boolean;
};
type Item = {
  id: string;
  description: string;
  amount: string;
  type: "INCOME" | "EXPENSE";
  date: string;
  notes: string | null;
  categoryId: string;
};

export function TransactionForm({
  categories,
  item,
}: {
  categories: Category[];
  item?: Item;
}) {
  const selectedType = item?.type ?? "EXPENSE";
  return (
    <form
      action={transactionAction}
      className="card form-card transaction-form"
    >
      {item && <input type="hidden" name="id" value={item.id} />}
      <label className="field">
        Descrição
        <input
          name="description"
          required
          maxLength={120}
          defaultValue={item?.description}
        />
      </label>
      <label className="field">
        Tipo
        <select name="type" defaultValue={selectedType}>
          <option value="EXPENSE">Despesa</option>
          <option value="INCOME">Receita</option>
        </select>
      </label>
      <label className="field">
        Valor
        <input
          name="amount"
          inputMode="decimal"
          placeholder="0,00"
          required
          defaultValue={item?.amount}
        />
      </label>
      <label className="field">
        Data
        <input
          type="date"
          name="occurredOn"
          required
          defaultValue={item?.date ?? currentCivilDate()}
        />
      </label>
      <label className="field">
        Categoria
        <select
          name="categoryId"
          required
          defaultValue={item?.categoryId ?? ""}
        >
          <option value="" disabled>
            Selecione
          </option>
          {categories
            .filter((category) => category.isActive)
            .map((category) => (
              <option key={category.id} value={category.id}>
                {category.name} - {category.type === "INCOME" ? "Receita" : "Despesa"}
              </option>
            ))}
        </select>
      </label>
      <label className="field">
        Observações (opcional)
        <textarea
          name="notes"
          rows={3}
          maxLength={1000}
          defaultValue={item?.notes ?? ""}
        />
      </label>
      <div className="row-actions">
        <button className="button">
          {item ? "Salvar alterações" : "Salvar lançamento"}
        </button>
        <Link className="button secondary" href="/transactions">
          Cancelar
        </Link>
      </div>
    </form>
  );
}

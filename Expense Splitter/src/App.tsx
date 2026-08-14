import { useState } from 'react'
import './App.css'
import { useAppState } from './useAppState'
import type { Expense } from './types'
import { PeopleList } from './components/PeopleList'
import { ExpenseList } from './components/ExpenseList'
import { ExpenseForm } from './components/ExpenseForm'
import { BalancesView } from './components/BalancesView'
import { SettleUpView } from './components/SettleUpView'

function App() {
  const [newPersonName, setNewPersonName] = useState('')
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)
  const { people, expenses, balances, transactions, addPerson, addExpense, editExpense, deleteExpense } =
    useAppState()

  function handleAddPerson(e: React.FormEvent) {
    e.preventDefault()
    addPerson(newPersonName)
    setNewPersonName('')
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Expense Splitter</h1>
        <p>Track shared expenses and settle up with friends.</p>
      </header>

      <section className="card">
        <h2>People</h2>
        <PeopleList people={people} />
        <form className="inline-form" onSubmit={handleAddPerson}>
          <input
            value={newPersonName}
            onChange={(e) => setNewPersonName(e.target.value)}
            placeholder="Name"
            aria-label="Person name"
          />
          <button type="submit">Add person</button>
        </form>
      </section>

      <section className="card">
        <h2>Expenses</h2>
        <ExpenseList
          people={people}
          expenses={expenses}
          onEdit={setEditingExpense}
          onDelete={deleteExpense}
        />
        <ExpenseForm
          people={people}
          editingExpense={editingExpense}
          onAddExpense={addExpense}
          onEditExpense={editExpense}
          onCancelEdit={() => setEditingExpense(null)}
        />
      </section>

      <section className="card">
        <h2>Balances</h2>
        <BalancesView people={people} balances={balances} />
      </section>

      <section className="card">
        <h2>Settle Up</h2>
        <SettleUpView people={people} transactions={transactions} onSettle={addExpense} />
      </section>
    </div>
  )
}

export default App

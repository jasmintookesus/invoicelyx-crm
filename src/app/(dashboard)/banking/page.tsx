"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Landmark, CreditCard, Wallet, DollarSign } from "lucide-react"
import { getBankAccounts, getTransactions } from "@/lib/supabase/queries"
import { useToast } from "@/components/ui/toast-provider"
import type { BankAccount, Transaction } from "@/types"

export default function BankingPage() {
  const { addToast } = useToast()
  const [loading, setLoading] = useState(true)
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [accountsData, transactionsData] = await Promise.all([
        getBankAccounts(),
        getTransactions(),
      ])
      setBankAccounts(accountsData)
      setTransactions(transactionsData)
    } catch (error) {
      console.error("Error loading data:", error)
      addToast({ type: "error", title: "Failed to load banking data" })
    } finally {
      setLoading(false)
    }
  }

  const totalBalance = bankAccounts.reduce((sum, acc) => sum + Number(acc.balance), 0)

  const getAccountIcon = (type: string) => {
    switch (type) {
      case "bank":
        return <Landmark className="h-5 w-5" />
      case "credit_card":
        return <CreditCard className="h-5 w-5" />
      case "cash":
        return <Wallet className="h-5 w-5" />
      default:
        return <Landmark className="h-5 w-5" />
    }
  }

  if (loading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Banking</h1>
          <p className="text-muted-foreground mt-1">
            Manage your bank accounts and view transactions
          </p>
        </div>
        <Card>
          <CardContent className="pt-6">
            <Skeleton className="h-16 w-48" />
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Banking</h1>
        <p className="text-muted-foreground mt-1">
          Manage your bank accounts and view transactions
        </p>
      </div>

      {/* Total Balance */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-muted-foreground">Total Balance</div>
              <div className="text-4xl font-bold mt-1">
                ${totalBalance.toLocaleString()}
              </div>
            </div>
            <DollarSign className="h-16 w-16 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>

      {/* Bank Accounts */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Accounts</h2>
        {bankAccounts.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <p className="text-muted-foreground">No bank accounts configured</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {bankAccounts.map((account) => (
              <Card key={account.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-muted rounded-lg">
                        {getAccountIcon(account.accountType)}
                      </div>
                      <div>
                        <CardTitle className="text-base">{account.name}</CardTitle>
                        <CardDescription className="capitalize">
                          {account.accountType.replace("_", " ")}
                        </CardDescription>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div
                    className={`text-2xl font-bold ${
                      Number(account.balance) >= 0 ? "text-green-600" : "text-red-600"
                    }`}
                  >
                    ${Number(account.balance).toLocaleString()}
                  </div>
                  {account.notes && (
                    <div className="text-sm text-muted-foreground mt-2">
                      {account.notes}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Recent Transactions */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Recent Transactions</h2>
        <Card>
          <CardContent className="p-0">
            {transactions.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-muted-foreground">No transactions found</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Account</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((transaction) => {
                    const account = (transaction as any).account
                    return (
                      <TableRow key={transaction.id}>
                        <TableCell>{transaction.transactionDate}</TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              transaction.type === "income"
                                ? "default"
                                : transaction.type === "expense"
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {transaction.type}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          {transaction.description || "-"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {account?.name || "-"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {transaction.category || "-"}
                        </TableCell>
                        <TableCell
                          className={`text-right font-semibold ${
                            transaction.type === "income"
                              ? "text-green-600"
                              : transaction.type === "expense"
                              ? "text-red-600"
                              : "text-blue-600"
                          }`}
                        >
                          {transaction.type === "income" ? "+" : transaction.type === "expense" ? "-" : ""}$
                          {Number(transaction.amount).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

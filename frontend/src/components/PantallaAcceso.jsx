import { Card } from '@heroui/react'

export const PantallaAcceso = ({ titulo, children }) => {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-fondo p-6">
      <div className="flex flex-col items-center gap-1 text-center">
        <p className="text-4xl font-extrabold tracking-tight text-tinta">
          Kento<span className="text-primario">.</span>
        </p>
        <p className="text-tenue">Tu gimnasio de artes marciales, en una sola app</p>
      </div>
      <Card className="w-full max-w-sm">
        <Card.Header>
          <Card.Title className="text-xl">{titulo}</Card.Title>
        </Card.Header>
        <Card.Content className="flex flex-col gap-4">{children}</Card.Content>
      </Card>
    </main>
  )
}

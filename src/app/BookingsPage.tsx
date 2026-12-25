import { useNavigate } from "@tanstack/react-router";
import { BookingStatsCards } from "@/features/bookings/BookingStatsCards";
import { BookingsTable } from "@/features/bookings/BookingsTable";
import { Button } from "@/shared/Button";
import { Card } from "@/shared/Card";
import { IconPlus } from "@/shared/icons";
import { PageHeader } from "@/shared/PageHeader";

export function ConsoleBookingsInner() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Semua booking" description="Lintas tenant — superadmin." />
      <BookingStatsCards kind="console" />
      <Card>
        <Card.Body className="p-0">
          <BookingsTable kind="console" />
        </Card.Body>
      </Card>
    </div>
  );
}

export default function BookingsPage() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Booking & QR"
        description="Pantau status dan lakukan check-in."
        actions={
          <Button
            size="sm"
            leadingIcon={<IconPlus size={14} />}
            onClick={() => void navigate({ to: "/bookings/new" })}
          >
            Booking
          </Button>
        }
      />
      <BookingStatsCards kind="tenant" />
      <Card>
        <Card.Body className="p-0">
          <BookingsTable kind="tenant" />
        </Card.Body>
      </Card>
    </div>
  );
}

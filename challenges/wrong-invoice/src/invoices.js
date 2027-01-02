export function createInvoicePages(invoices) {
  return {
    list(user) {
      if (!user) return { status: 401 };
      const mine = invoices.filter((invoice) => invoice.customerId === user.id);
      return { status: 200, invoices: mine.map(({ id, total }) => ({ id, total })) };
    },

    show(user, id) {
      if (!user) return { status: 401 };

      const invoice = invoices.find((other) => other.id === Number(id));
      if (!invoice) return { status: 404 };

      return { status: 200, invoice };
    },
  };
}

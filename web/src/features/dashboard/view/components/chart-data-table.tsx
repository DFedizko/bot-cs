type ChartDataRow = { key: string; name: string; text: string };

type ChartDataTableProps = { headers: [string, string]; rows: ReadonlyArray<ChartDataRow> };

export function ChartDataTable({ headers: [nameHeader, valueHeader], rows }: ChartDataTableProps) {
    return (
        <table className="sr-only">
            <thead>
                <tr>
                    <th scope="col">{nameHeader}</th>
                    <th scope="col">{valueHeader}</th>
                </tr>
            </thead>
            <tbody>
                {rows.map(({ key, name, text }) => (
                    <tr key={key}>
                        <th scope="row">{name}</th>
                        <td>{text}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

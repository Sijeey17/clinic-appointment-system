export default function AdminDashboard() {
    return (
        <div>
            <h2 className="text-2xl font-bold text-slate-900">
                Admin Dashboard
            </h2>

            <p className="mt-2 text-slate-500">
                Welcome to the ClinicCare administration portal.
            </p>

            <div className="mt-6 rounded-xl border bg-white p-6">
                <h3 className="font-semibold">
                    Administrator Authentication Successful!
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                    You have successfully logged in as an administrator.
                </p>
            </div>
        </div>
    );
}
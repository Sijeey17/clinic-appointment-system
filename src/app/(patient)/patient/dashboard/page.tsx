export default function PatientDashboard() {
    return (
        <div>
            <h2 className="text-2xl font-bold text-slate-900">
                Patient Dashboard
            </h2>

            <p className="mt-2 text-slate-500">
                Welcome to your ClinicCare patient portal.
            </p>

            <div className="mt-6 rounded-xl border bg-white p-6">
                <h3 className="font-semibold">
                    Authentication Successful!
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                    You have successfully logged in as a patient.
                </p>
            </div>
        </div>
    );
}
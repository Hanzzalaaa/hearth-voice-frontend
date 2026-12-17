import {
  Snowflake,
  Droplets,
  Zap,
  X,
  CircleHelp,
  Mic,
  ClipboardCheck,
  CalendarCheck,
} from "lucide-react";
import { useRef, useState } from "react";

const services = [
  {
    name: "AC Repair",
    icon: Snowflake,
    detail:
      "For a home air conditioner that isn’t cooling, is leaking, or is making unusual noises.",
    example: "I’d like to book AC repair for tomorrow at 2 PM.",
  },
  {
    name: "Plumbing",
    icon: Droplets,
    detail:
      "For home plumbing issues such as a dripping tap, a leaking pipe, or a blocked drain.",
    example: "I need a plumber for a leaking tap on Friday at 10 AM.",
  },
  {
    name: "Electrical Maintenance",
    icon: Zap,
    detail:
      "For home wiring, light switches and outlets. Device and appliance repair is outside this service.",
    example: "Can I schedule an electrical outlet check for Tuesday at noon?",
  },
];
export function ServiceGuide() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, set] = useState(0);
  const service = services[selected];
  return (
    <div className="services" aria-label="Available services">
      {services.map(({ name, icon: Icon }, i) => (
        <button
          key={name}
          aria-haspopup="dialog"
          onClick={() => {
            set(i);
            dialog.current?.showModal();
          }}
        >
          <Icon />
          {name}
        </button>
      ))}
      <dialog
        ref={dialog}
        aria-labelledby="service-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="dialog-content">
          <div className="panel-heading">
            <h2 id="service-title">
              <service.icon />
              {service.name}
            </h2>
            <button
              className="icon-btn"
              aria-label="Close service details"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <p>{service.detail}</p>
          <blockquote>
            <strong>Try saying</strong>“{service.example}”
          </blockquote>
          <p className="small">
            This demo simulates a visit. No technician will be dispatched.
          </p>
        </div>
      </dialog>
    </div>
  );
}
export function Help() {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className="help"
        aria-label="How it works"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
      >
        <CircleHelp />
        How it works
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="help-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="dialog-content">
          <div className="panel-heading">
            <h2 id="help-title">How it works</h2>
            <button
              className="icon-btn"
              aria-label="Close help"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <ol>
            <li>
              <Mic />
              <div>
                <strong>Start a conversation</strong>Allow microphone access,
                then tell Hearth which service you need. Use fictional details
                for this demo.
              </div>
            </li>
            <li>
              <CalendarCheck />
              <div>
                <strong>Choose a time</strong>Give your name and a future date
                and time. Interrupt anytime to correct a detail.
              </div>
            </li>
            <li>
              <ClipboardCheck />
              <div>
                <strong>Review and confirm</strong>Check the details and say
                “Yes, confirm it.” You can change them during this call.
              </div>
            </li>
          </ol>
          <p className="small">
            Calls use live AI credits. No real appointment is made. End the call
            with the button or say “Goodbye.”
          </p>
        </div>
      </dialog>
    </>
  );
}

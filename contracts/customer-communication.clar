;; Customer Communication Contract
;; Manages customer notifications, satisfaction tracking, and warranty coordination

;; Constants
(define-constant CONTRACT-OWNER tx-sender)
(define-constant ERR-NOT-AUTHORIZED (err u500))
(define-constant ERR-INVALID-COMMUNICATION-ID (err u501))
(define-constant ERR-COMMUNICATION-ALREADY-EXISTS (err u502))
(define-constant ERR-INVALID-CUSTOMER-ID (err u503))
(define-constant ERR-INVALID-SATISFACTION-SCORE (err u504))
(define-constant ERR-INVALID-PRIORITY (err u505))
(define-constant ERR-AGENT-NOT-FOUND (err u506))
(define-constant ERR-INVALID-CHANNEL (err u507))
(define-constant ERR-INVALID-STATUS (err u508))

;; Communication channels
(define-constant CHANNEL-EMAIL u1)
(define-constant CHANNEL-SMS u2)
(define-constant CHANNEL-PHONE u3)
(define-constant CHANNEL-IN-APP u4)
(define-constant CHANNEL-MAIL u5)

;; Communication types
(define-constant TYPE-STATUS-UPDATE u1)
(define-constant TYPE-SATISFACTION-SURVEY u2)
(define-constant TYPE-WARRANTY-INFO u3)
(define-constant TYPE-REFUND-NOTICE u4)
(define-constant TYPE-COMPLETION-NOTICE u5)
(define-constant TYPE-ISSUE-RESOLUTION u6)

;; Communication status
(define-constant STATUS-PENDING u1)
(define-constant STATUS-SENT u2)
(define-constant STATUS-DELIVERED u3)
(define-constant STATUS-READ u4)
(define-constant STATUS-RESPONDED u5)
(define-constant STATUS-FAILED u6)

;; Priority levels
(define-constant PRIORITY-LOW u1)
(define-constant PRIORITY-NORMAL u2)
(define-constant PRIORITY-HIGH u3)
(define-constant PRIORITY-URGENT u4)

;; Data structures
(define-map communications
  { communication-id: uint }
  {
    customer-id: principal,
    return-id: uint,
    communication-type: uint,
    channel: uint,
    priority: uint,
    status: uint,
    subject: (string-ascii 200),
    message: (string-ascii 1000),
    sent-date: uint,
    delivered-date: (optional uint),
    read-date: (optional uint),
    response-date: (optional uint),
    agent-id: principal,
    notes: (string-ascii 500)
  }
)

(define-map customer-preferences
  { customer-id: principal }
  {
    preferred-channel: uint,
    backup-channel: uint,
    notification-frequency: uint,
    language-preference: (string-ascii 10),
    timezone: (string-ascii 50),
    opt-out-marketing: bool,
    last-updated: uint
  }
)

(define-map satisfaction-surveys
  { survey-id: uint }
  {
    customer-id: principal,
    return-id: uint,
    overall-satisfaction: uint,
    process-speed: uint,
    communication-quality: uint,
    outcome-satisfaction: uint,
    likelihood-to-recommend: uint,
    feedback-text: (string-ascii 1000),
    survey-date: uint,
    follow-up-required: bool
  }
)

(define-map communication-agents
  { agent-id: principal }
  {
    name: (string-ascii 100),
    department: (string-ascii 50),
    skill-level: uint,
    languages: (list 5 (string-ascii 10)),
    active-communications: uint,
    completed-communications: uint,
    average-response-time: uint,
    customer-rating: uint,
    authorized: bool,
    hire-date: uint
  }
)

(define-map warranty-records
  { warranty-id: uint }
  {
    customer-id: principal,
    product-id: (string-ascii 50),
    return-id: uint,
    manufacturer: (string-ascii 100),
    warranty-type: (string-ascii 50),
    warranty-start: uint,
    warranty-end: uint,
    claim-status: (string-ascii 50),
    claim-amount: uint,
    processing-agent: principal,
    notes: (string-ascii 500)
  }
)

(define-map communication-templates
  { template-id: uint }
  {
    template-name: (string-ascii 100),
    communication-type: uint,
    subject-template: (string-ascii 200),
    message-template: (string-ascii 1000),
    variables: (list 10 (string-ascii 50)),
    active: bool,
    created-date: uint,
    last-modified: uint
  }
)

(define-map customer-interaction-history
  { customer-id: principal, interaction-id: uint }
  {
    interaction-type: (string-ascii 50),
    interaction-date: uint,
    agent-id: principal,
    duration-minutes: uint,
    resolution-status: (string-ascii 50),
    satisfaction-score: uint,
    notes: (string-ascii 500)
  }
)

;; Data variables
(define-data-var next-communication-id uint u1)
(define-data-var next-survey-id uint u1)
(define-data-var next-warranty-id uint u1)
(define-data-var next-template-id uint u1)
(define-data-var total-communications uint u0)
(define-data-var average-satisfaction-score uint u0)
(define-data-var average-response-time uint u0)

;; Agent management functions
(define-public (register-communication-agent
  (agent principal)
  (name (string-ascii 100))
  (department (string-ascii 50))
  (skill-level uint)
  (languages (list 5 (string-ascii 10)))
)
  (begin
    (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
    (asserts! (and (>= skill-level u1) (<= skill-level u5)) ERR-INVALID-PRIORITY)

    (map-set communication-agents
      { agent-id: agent }
      {
        name: name,
        department: department,
        skill-level: skill-level,
        languages: languages,
        active-communications: u0,
        completed-communications: u0,
        average-response-time: u0,
        customer-rating: u100,
        authorized: true,
        hire-date: block-height
      }
    )
    (ok true)
  )
)

(define-public (update-agent-authorization (agent principal) (authorized bool))
  (let
    (
      (agent-data (unwrap! (map-get? communication-agents { agent-id: agent }) ERR-AGENT-NOT-FOUND))
    )
    (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)

    (map-set communication-agents
      { agent-id: agent }
      (merge agent-data { authorized: authorized })
    )
    (ok true)
  )
)

;; Customer preference management
(define-public (set-customer-preferences
  (preferred-channel uint)
  (backup-channel uint)
  (notification-frequency uint)
  (language-preference (string-ascii 10))
  (timezone (string-ascii 50))
  (opt-out-marketing bool)
)
  (begin
    ;; Validate channels
    (asserts! (and (>= preferred-channel u1) (<= preferred-channel u5)) ERR-INVALID-CHANNEL)
    (asserts! (and (>= backup-channel u1) (<= backup-channel u5)) ERR-INVALID-CHANNEL)

    (map-set customer-preferences
      { customer-id: tx-sender }
      {
        preferred-channel: preferred-channel,
        backup-channel: backup-channel,
        notification-frequency: notification-frequency,
        language-preference: language-preference,
        timezone: timezone,
        opt-out-marketing: opt-out-marketing,
        last-updated: block-height
      }
    )
    (ok true)
  )
)

;; Communication functions
(define-public (send-communication
  (customer-id principal)
  (return-id uint)
  (communication-type uint)
  (channel uint)
  (priority uint)
  (subject (string-ascii 200))
  (message (string-ascii 1000))
)
  (let
    (
      (communication-id (var-get next-communication-id))
      (agent-data (unwrap! (map-get? communication-agents { agent-id: tx-sender }) ERR-AGENT-NOT-FOUND))
    )
    ;; Check if agent is authorized
    (asserts! (get authorized agent-data) ERR-NOT-AUTHORIZED)

    ;; Validate inputs
    (asserts! (and (>= communication-type u1) (<= communication-type u6)) ERR-INVALID-STATUS)
    (asserts! (and (>= channel u1) (<= channel u5)) ERR-INVALID-CHANNEL)
    (asserts! (and (>= priority u1) (<= priority u4)) ERR-INVALID-PRIORITY)

    ;; Create communication record
    (map-set communications
      { communication-id: communication-id }
      {
        customer-id: customer-id,
        return-id: return-id,
        communication-type: communication-type,
        channel: channel,
        priority: priority,
        status: STATUS-SENT,
        subject: subject,
        message: message,
        sent-date: block-height,
        delivered-date: none,
        read-date: none,
        response-date: none,
        agent-id: tx-sender,
        notes: ""
      }
    )

    ;; Update agent statistics
    (map-set communication-agents
      { agent-id: tx-sender }
      (merge agent-data {
        active-communications: (+ (get active-communications agent-data) u1)
      })
    )

    ;; Update counters
    (var-set next-communication-id (+ communication-id u1))
    (var-set total-communications (+ (var-get total-communications) u1))

    (ok communication-id)
  )
)

(define-public (update-communication-status
  (communication-id uint)
  (new-status uint)
  (notes (string-ascii 500))
)
  (let
    (
      (comm-data (unwrap! (map-get? communications { communication-id: communication-id }) ERR-INVALID-COMMUNICATION-ID))
      (agent-data (unwrap! (map-get? communication-agents { agent-id: tx-sender }) ERR-AGENT-NOT-FOUND))
    )
    ;; Check authorization
    (asserts! (get authorized agent-data) ERR-NOT-AUTHORIZED)
    (asserts! (is-eq (get agent-id comm-data) tx-sender) ERR-NOT-AUTHORIZED)

    ;; Validate status
    (asserts! (and (>= new-status u1) (<= new-status u6)) ERR-INVALID-STATUS)

    ;; Update communication status with appropriate timestamps
    (map-set communications
      { communication-id: communication-id }
      (merge comm-data {
        status: new-status,
        delivered-date: (if (is-eq new-status STATUS-DELIVERED) (some block-height) (get delivered-date comm-data)),
        read-date: (if (is-eq new-status STATUS-READ) (some block-height) (get read-date comm-data)),
        response-date: (if (is-eq new-status STATUS-RESPONDED) (some block-height) (get response-date comm-data)),
        notes: notes
      })
    )

    (ok true)
  )
)

;; Satisfaction survey functions
(define-public (create-satisfaction-survey
  (customer-id principal)
  (return-id uint)
  (overall-satisfaction uint)
  (process-speed uint)
  (communication-quality uint)
  (outcome-satisfaction uint)
  (likelihood-to-recommend uint)
  (feedback-text (string-ascii 1000))
)
  (let
    (
      (survey-id (var-get next-survey-id))
    )
    ;; Validate satisfaction scores (1-10 scale)
    (asserts! (and (>= overall-satisfaction u1) (<= overall-satisfaction u10)) ERR-INVALID-SATISFACTION-SCORE)
    (asserts! (and (>= process-speed u1) (<= process-speed u10)) ERR-INVALID-SATISFACTION-SCORE)
    (asserts! (and (>= communication-quality u1) (<= communication-quality u10)) ERR-INVALID-SATISFACTION-SCORE)
    (asserts! (and (>= outcome-satisfaction u1) (<= outcome-satisfaction u10)) ERR-INVALID-SATISFACTION-SCORE)
    (asserts! (and (>= likelihood-to-recommend u1) (<= likelihood-to-recommend u10)) ERR-INVALID-SATISFACTION-SCORE)

    ;; Only customer can submit their own survey
    (asserts! (is-eq tx-sender customer-id) ERR-NOT-AUTHORIZED)

    ;; Create survey record
    (map-set satisfaction-surveys
      { survey-id: survey-id }
      {
        customer-id: customer-id,
        return-id: return-id,
        overall-satisfaction: overall-satisfaction,
        process-speed: process-speed,
        communication-quality: communication-quality,
        outcome-satisfaction: outcome-satisfaction,
        likelihood-to-recommend: likelihood-to-recommend,
        feedback-text: feedback-text,
        survey-date: block-height,
        follow-up-required: (< overall-satisfaction u7)
      }
    )

    ;; Update global satisfaction average
    (update-satisfaction-average overall-satisfaction)

    ;; Update counters
    (var-set next-survey-id (+ survey-id u1))

    (ok survey-id)
  )
)

;; Warranty management functions
(define-public (create-warranty-record
  (customer-id principal)
  (product-id (string-ascii 50))
  (return-id uint)
  (manufacturer (string-ascii 100))
  (warranty-type (string-ascii 50))
  (warranty-start uint)
  (warranty-end uint)
  (claim-amount uint)
)
  (let
    (
      (warranty-id (var-get next-warranty-id))
      (agent-data (unwrap! (map-get? communication-agents { agent-id: tx-sender }) ERR-AGENT-NOT-FOUND))
    )
    ;; Check if agent is authorized
    (asserts! (get authorized agent-data) ERR-NOT-AUTHORIZED)

    ;; Create warranty record
    (map-set warranty-records
      { warranty-id: warranty-id }
      {
        customer-id: customer-id,
        product-id: product-id,
        return-id: return-id,
        manufacturer: manufacturer,
        warranty-type: warranty-type,
        warranty-start: warranty-start,
        warranty-end: warranty-end,
        claim-status: "Submitted",
        claim-amount: claim-amount,
        processing-agent: tx-sender,
        notes: ""
      }
    )

    ;; Update counters
    (var-set next-warranty-id (+ warranty-id u1))

    (ok warranty-id)
  )
)

(define-public (update-warranty-status
  (warranty-id uint)
  (claim-status (string-ascii 50))
  (notes (string-ascii 500))
)
  (let
    (
      (warranty-data (unwrap! (map-get? warranty-records { warranty-id: warranty-id }) ERR-INVALID-COMMUNICATION-ID))
      (agent-data (unwrap! (map-get? communication-agents { agent-id: tx-sender }) ERR-AGENT-NOT-FOUND))
    )
    ;; Check authorization
    (asserts! (get authorized agent-data) ERR-NOT-AUTHORIZED)
    (asserts! (is-eq (get processing-agent warranty-data) tx-sender) ERR-NOT-AUTHORIZED)

    ;; Update warranty status
    (map-set warranty-records
      { warranty-id: warranty-id }
      (merge warranty-data {
        claim-status: claim-status,
        notes: notes
      })
    )

    (ok true)
  )
)

;; Template management functions
(define-public (create-communication-template
  (template-name (string-ascii 100))
  (communication-type uint)
  (subject-template (string-ascii 200))
  (message-template (string-ascii 1000))
  (variables (list 10 (string-ascii 50)))
)
  (let
    (
      (template-id (var-get next-template-id))
    )
    (asserts! (is-eq tx-sender CONTRACT-OWNER) ERR-NOT-AUTHORIZED)
    (asserts! (and (>= communication-type u1) (<= communication-type u6)) ERR-INVALID-STATUS)

    (map-set communication-templates
      { template-id: template-id }
      {
        template-name: template-name,
        communication-type: communication-type,
        subject-template: subject-template,
        message-template: message-template,
        variables: variables,
        active: true,
        created-date: block-height,
        last-modified: block-height
      }
    )

    (var-set next-template-id (+ template-id u1))
    (ok template-id)
  )
)

;; Helper functions
(define-private (update-satisfaction-average (new-score uint))
  (let
    (
      (current-avg (var-get average-satisfaction-score))
      (total-surveys (var-get next-survey-id))
      (new-avg (/ (+ (* current-avg (- total-surveys u1)) new-score) total-surveys))
    )
    (var-set average-satisfaction-score new-avg)
  )
)

;; Read-only functions
(define-read-only (get-communication-details (communication-id uint))
  (map-get? communications { communication-id: communication-id })
)

(define-read-only (get-customer-preferences (customer-id principal))
  (map-get? customer-preferences { customer-id: customer-id })
)

(define-read-only (get-satisfaction-survey (survey-id uint))
  (map-get? satisfaction-surveys { survey-id: survey-id })
)

(define-read-only (get-agent-profile (agent-id principal))
  (map-get? communication-agents { agent-id: agent-id })
)

(define-read-only (get-warranty-record (warranty-id uint))
  (map-get? warranty-records { warranty-id: warranty-id })
)

(define-read-only (get-communication-template (template-id uint))
  (map-get? communication-templates { template-id: template-id })
)

(define-read-only (get-customer-interaction (customer-id principal) (interaction-id uint))
  (map-get? customer-interaction-history { customer-id: customer-id, interaction-id: interaction-id })
)

(define-read-only (get-channel-text (channel uint))
  (if (is-eq channel CHANNEL-EMAIL)
    (some "Email")
    (if (is-eq channel CHANNEL-SMS)
      (some "SMS")
      (if (is-eq channel CHANNEL-PHONE)
        (some "Phone")
        (if (is-eq channel CHANNEL-IN-APP)
          (some "In-App Notification")
          (if (is-eq channel CHANNEL-MAIL)
            (some "Physical Mail")
            none
          )
        )
      )
    )
  )
)

(define-read-only (get-communication-type-text (comm-type uint))
  (if (is-eq comm-type TYPE-STATUS-UPDATE)
    (some "Status Update")
    (if (is-eq comm-type TYPE-SATISFACTION-SURVEY)
      (some "Satisfaction Survey")
      (if (is-eq comm-type TYPE-WARRANTY-INFO)
        (some "Warranty Information")
        (if (is-eq comm-type TYPE-REFUND-NOTICE)
          (some "Refund Notice")
          (if (is-eq comm-type TYPE-COMPLETION-NOTICE)
            (some "Completion Notice")
            (if (is-eq comm-type TYPE-ISSUE-RESOLUTION)
              (some "Issue Resolution")
              none
            )
          )
        )
      )
    )
  )
)

(define-read-only (get-communication-status-text (status uint))
  (if (is-eq status STATUS-PENDING)
    (some "Pending")
    (if (is-eq status STATUS-SENT)
      (some "Sent")
      (if (is-eq status STATUS-DELIVERED)
        (some "Delivered")
        (if (is-eq status STATUS-READ)
          (some "Read")
          (if (is-eq status STATUS-RESPONDED)
            (some "Responded")
            (if (is-eq status STATUS-FAILED)
              (some "Failed")
              none
            )
          )
        )
      )
    )
  )
)

(define-read-only (calculate-customer-satisfaction-trend (customer-id principal))
  ;; This would calculate satisfaction trend over time for a customer
  ;; Implementation would require iterating through surveys
  (some u75) ;; Placeholder return
)

(define-read-only (get-total-communications)
  (var-get total-communications)
)

(define-read-only (get-average-satisfaction-score)
  (var-get average-satisfaction-score)
)

(define-read-only (get-next-communication-id)
  (var-get next-communication-id)
)

;; Initialize contract owner as authorized agent
(map-set communication-agents
  { agent-id: CONTRACT-OWNER }
  {
    name: "Contract Owner",
    department: "Administration",
    skill-level: u5,
    languages: (list "EN" "ES" "FR" "DE" "IT"),
    active-communications: u0,
    completed-communications: u0,
    average-response-time: u0,
    customer-rating: u100,
    authorized: true,
    hire-date: block-height
  }
)

import { describe, it, expect, beforeEach } from "vitest"

// Mock Customer Communication Contract
const mockCommContract = {
  communications: new Map(),
  customerPreferences: new Map(),
  satisfactionSurveys: new Map(),
  communicationAgents: new Map(),
  warrantyRecords: new Map(),
  communicationTemplates: new Map(),
  nextCommunicationId: 1,
  nextSurveyId: 1,
  nextWarrantyId: 1,
  nextTemplateId: 1,
  totalCommunications: 0,
  averageSatisfactionScore: 0,
  contractOwner: "ST1PQHQKV0RJXZFY1DGX8MNSNYVE3VGZJSRTPGZGM",
  
  // Constants
  CHANNEL_EMAIL: 1,
  CHANNEL_SMS: 2,
  CHANNEL_PHONE: 3,
  CHANNEL_IN_APP: 4,
  
  TYPE_STATUS_UPDATE: 1,
  TYPE_SATISFACTION_SURVEY: 2,
  TYPE_WARRANTY_INFO: 3,
  
  STATUS_PENDING: 1,
  STATUS_SENT: 2,
  STATUS_DELIVERED: 3,
  STATUS_READ: 4,
  STATUS_RESPONDED: 5,
  
  PRIORITY_NORMAL: 2,
  PRIORITY_HIGH: 3,
  
  registerCommunicationAgent(agent, name, department, skillLevel, languages, caller) {
    if (caller !== this.contractOwner) {
      return { error: "ERR-NOT-AUTHORIZED" }
    }
    
    if (skillLevel < 1 || skillLevel > 5) {
      return { error: "ERR-INVALID-PRIORITY" }
    }
    
    this.communicationAgents.set(agent, {
      name,
      department,
      skillLevel,
      languages,
      activeCommunications: 0,
      completedCommunications: 0,
      averageResponseTime: 0,
      customerRating: 100,
      authorized: true,
      hireDate: Date.now(),
    })
    
    return { success: true }
  },
  
  setCustomerPreferences(
      preferredChannel,
      backupChannel,
      notificationFrequency,
      languagePreference,
      timezone,
      optOutMarketing,
      caller,
  ) {
    if (preferredChannel < 1 || preferredChannel > 5 || backupChannel < 1 || backupChannel > 5) {
      return { error: "ERR-INVALID-CHANNEL" }
    }
    
    this.customerPreferences.set(caller, {
      preferredChannel,
      backupChannel,
      notificationFrequency,
      languagePreference,
      timezone,
      optOutMarketing,
      lastUpdated: Date.now(),
    })
    
    return { success: true }
  },
  
  sendCommunication(customerId, returnId, communicationType, channel, priority, subject, message, caller) {
    const agentData = this.communicationAgents.get(caller)
    if (!agentData || !agentData.authorized) {
      return { error: "ERR-AGENT-NOT-FOUND" }
    }
    
    if (communicationType < 1 || communicationType > 6) {
      return { error: "ERR-INVALID-STATUS" }
    }
    
    if (channel < 1 || channel > 5) {
      return { error: "ERR-INVALID-CHANNEL" }
    }
    
    if (priority < 1 || priority > 4) {
      return { error: "ERR-INVALID-PRIORITY" }
    }
    
    const communicationId = this.nextCommunicationId++
    
    this.communications.set(communicationId, {
      customerId,
      returnId,
      communicationType,
      channel,
      priority,
      status: this.STATUS_SENT,
      subject,
      message,
      sentDate: Date.now(),
      deliveredDate: null,
      readDate: null,
      responseDate: null,
      agentId: caller,
      notes: "",
    })
    
    // Update agent stats
    this.communicationAgents.set(caller, {
      ...agentData,
      activeCommunications: agentData.activeCommunications + 1,
    })
    
    this.totalCommunications++
    return { success: communicationId }
  },
  
  updateCommunicationStatus(communicationId, newStatus, notes, caller) {
    const commData = this.communications.get(communicationId)
    if (!commData) {
      return { error: "ERR-INVALID-COMMUNICATION-ID" }
    }
    
    const agentData = this.communicationAgents.get(caller)
    if (!agentData || !agentData.authorized || commData.agentId !== caller) {
      return { error: "ERR-NOT-AUTHORIZED" }
    }
    
    if (newStatus < 1 || newStatus > 6) {
      return { error: "ERR-INVALID-STATUS" }
    }
    
    const now = Date.now()
    const updatedComm = {
      ...commData,
      status: newStatus,
      notes,
    }
    
    // Set appropriate timestamps
    if (newStatus === this.STATUS_DELIVERED) {
      updatedComm.deliveredDate = now
    } else if (newStatus === this.STATUS_READ) {
      updatedComm.readDate = now
    } else if (newStatus === this.STATUS_RESPONDED) {
      updatedComm.responseDate = now
    }
    
    this.communications.set(communicationId, updatedComm)
    return { success: true }
  },
  
  createSatisfactionSurvey(
      customerId,
      returnId,
      overallSatisfaction,
      processSpeed,
      communicationQuality,
      outcomeSatisfaction,
      likelihoodToRecommend,
      feedbackText,
      caller,
  ) {
    // Validate satisfaction scores (1-10 scale)
    const scores = [overallSatisfaction, processSpeed, communicationQuality, outcomeSatisfaction, likelihoodToRecommend]
    for (const score of scores) {
      if (score < 1 || score > 10) {
        return { error: "ERR-INVALID-SATISFACTION-SCORE" }
      }
    }
    
    // Only customer can submit their own survey
    if (caller !== customerId) {
      return { error: "ERR-NOT-AUTHORIZED" }
    }
    
    const surveyId = this.nextSurveyId++
    
    this.satisfactionSurveys.set(surveyId, {
      customerId,
      returnId,
      overallSatisfaction,
      processSpeed,
      communicationQuality,
      outcomeSatisfaction,
      likelihoodToRecommend,
      feedbackText,
      surveyDate: Date.now(),
      followUpRequired: overallSatisfaction < 7,
    })
    
    // Update global satisfaction average
    this.updateSatisfactionAverage(overallSatisfaction)
    
    return { success: surveyId }
  },
  
  createWarrantyRecord(
      customerId,
      productId,
      returnId,
      manufacturer,
      warrantyType,
      warrantyStart,
      warrantyEnd,
      claimAmount,
      caller,
  ) {
    const agentData = this.communicationAgents.get(caller)
    if (!agentData || !agentData.authorized) {
      return { error: "ERR-AGENT-NOT-FOUND" }
    }
    
    const warrantyId = this.nextWarrantyId++
    
    this.warrantyRecords.set(warrantyId, {
      customerId,
      productId,
      returnId,
      manufacturer,
      warrantyType,
      warrantyStart,
      warrantyEnd,
      claimStatus: "Submitted",
      claimAmount,
      processingAgent: caller,
      notes: "",
    })
    
    return { success: warrantyId }
  },
  
  updateWarrantyStatus(warrantyId, claimStatus, notes, caller) {
    const warrantyData = this.warrantyRecords.get(warrantyId)
    if (!warrantyData) {
      return { error: "ERR-INVALID-COMMUNICATION-ID" }
    }
    
    const agentData = this.communicationAgents.get(caller)
    if (!agentData || !agentData.authorized || warrantyData.processingAgent !== caller) {
      return { error: "ERR-NOT-AUTHORIZED" }
    }
    
    this.warrantyRecords.set(warrantyId, {
      ...warrantyData,
      claimStatus,
      notes,
    })
    
    return { success: true }
  },
  
  createCommunicationTemplate(templateName, communicationType, subjectTemplate, messageTemplate, variables, caller) {
    if (caller !== this.contractOwner) {
      return { error: "ERR-NOT-AUTHORIZED" }
    }
    
    if (communicationType < 1 || communicationType > 6) {
      return { error: "ERR-INVALID-STATUS" }
    }
    
    const templateId = this.nextTemplateId++
    
    this.communicationTemplates.set(templateId, {
      templateName,
      communicationType,
      subjectTemplate,
      messageTemplate,
      variables,
      active: true,
      createdDate: Date.now(),
      lastModified: Date.now(),
    })
    
    return { success: templateId }
  },
  
  updateSatisfactionAverage(newScore) {
    const currentAvg = this.averageSatisfactionScore
    const totalSurveys = this.nextSurveyId - 1
    const newAvg = Math.floor((currentAvg * (totalSurveys - 1) + newScore) / totalSurveys)
    this.averageSatisfactionScore = newAvg
  },
  
  getCommunicationDetails(communicationId) {
    return this.communications.get(communicationId) || null
  },
  
  getCustomerPreferences(customerId) {
    return this.customerPreferences.get(customerId) || null
  },
  
  getSatisfactionSurvey(surveyId) {
    return this.satisfactionSurveys.get(surveyId) || null
  },
  
  getWarrantyRecord(warrantyId) {
    return this.warrantyRecords.get(warrantyId) || null
  },
}

describe("Customer Communication Contract", () => {
  beforeEach(() => {
    // Reset contract state
    mockCommContract.communications.clear()
    mockCommContract.customerPreferences.clear()
    mockCommContract.satisfactionSurveys.clear()
    mockCommContract.communicationAgents.clear()
    mockCommContract.warrantyRecords.clear()
    mockCommContract.communicationTemplates.clear()
    mockCommContract.nextCommunicationId = 1
    mockCommContract.nextSurveyId = 1
    mockCommContract.nextWarrantyId = 1
    mockCommContract.nextTemplateId = 1
    mockCommContract.totalCommunications = 0
    mockCommContract.averageSatisfactionScore = 0
    
    // Initialize contract owner as agent
    mockCommContract.communicationAgents.set(mockCommContract.contractOwner, {
      name: "Contract Owner",
      department: "Administration",
      skillLevel: 5,
      languages: ["EN", "ES"],
      activeCommunications: 0,
      completedCommunications: 0,
      averageResponseTime: 0,
      customerRating: 100,
      authorized: true,
      hireDate: Date.now(),
    })
  })
  
  describe("Agent Management", () => {
    it("should register communication agent successfully", () => {
      const agent = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const result = mockCommContract.registerCommunicationAgent(
          agent,
          "Jane Agent",
          "Customer Service",
          4,
          ["EN", "FR"],
          mockCommContract.contractOwner,
      )
      
      expect(result.success).toBe(true)
      expect(mockCommContract.communicationAgents.has(agent)).toBe(true)
    })
    
    it("should reject registration from non-owner", () => {
      const agent = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const nonOwner = "ST3PF13W7Z0RRM42A8VZRVFQ75SV1K26RXEP8YGKJ"
      const result = mockCommContract.registerCommunicationAgent(
          agent,
          "Jane Agent",
          "Customer Service",
          4,
          ["EN"],
          nonOwner,
      )
      
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
    
    it("should reject invalid skill level", () => {
      const agent = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const result = mockCommContract.registerCommunicationAgent(
          agent,
          "Jane Agent",
          "Customer Service",
          10,
          ["EN"],
          mockCommContract.contractOwner,
      )
      
      expect(result.error).toBe("ERR-INVALID-PRIORITY")
    })
  })
  
  describe("Customer Preferences", () => {
    it("should set customer preferences successfully", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const result = mockCommContract.setCustomerPreferences(
          mockCommContract.CHANNEL_EMAIL,
          mockCommContract.CHANNEL_SMS,
          2,
          "EN",
          "UTC-5",
          false,
          customer,
      )
      
      expect(result.success).toBe(true)
      
      const preferences = mockCommContract.getCustomerPreferences(customer)
      expect(preferences.preferredChannel).toBe(mockCommContract.CHANNEL_EMAIL)
      expect(preferences.backupChannel).toBe(mockCommContract.CHANNEL_SMS)
      expect(preferences.optOutMarketing).toBe(false)
    })
    
    it("should reject invalid channel", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const result = mockCommContract.setCustomerPreferences(
          99,
          mockCommContract.CHANNEL_SMS,
          2,
          "EN",
          "UTC-5",
          false,
          customer,
      )
      
      expect(result.error).toBe("ERR-INVALID-CHANNEL")
    })
  })
  
  describe("Communication Management", () => {
    it("should send communication successfully", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const result = mockCommContract.sendCommunication(
          customer,
          1,
          mockCommContract.TYPE_STATUS_UPDATE,
          mockCommContract.CHANNEL_EMAIL,
          mockCommContract.PRIORITY_NORMAL,
          "Return Status Update",
          "Your return has been received",
          mockCommContract.contractOwner,
      )
      
      expect(result.success).toBe(1)
      expect(mockCommContract.totalCommunications).toBe(1)
      
      const communication = mockCommContract.getCommunicationDetails(1)
      expect(communication.customerId).toBe(customer)
      expect(communication.status).toBe(mockCommContract.STATUS_SENT)
      expect(communication.subject).toBe("Return Status Update")
    })
    
    it("should reject communication from unauthorized agent", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const unauthorizedUser = "ST3PF13W7Z0RRM42A8VZRVFQ75SV1K26RXEP8YGKJ"
      const result = mockCommContract.sendCommunication(
          customer,
          1,
          mockCommContract.TYPE_STATUS_UPDATE,
          mockCommContract.CHANNEL_EMAIL,
          mockCommContract.PRIORITY_NORMAL,
          "Unauthorized",
          "Message",
          unauthorizedUser,
      )
      
      expect(result.error).toBe("ERR-AGENT-NOT-FOUND")
    })
    
    it("should reject invalid communication type", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const result = mockCommContract.sendCommunication(
          customer,
          1,
          99,
          mockCommContract.CHANNEL_EMAIL,
          mockCommContract.PRIORITY_NORMAL,
          "Invalid Type",
          "Message",
          mockCommContract.contractOwner,
      )
      
      expect(result.error).toBe("ERR-INVALID-STATUS")
    })
    
    it("should reject invalid channel", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const result = mockCommContract.sendCommunication(
          customer,
          1,
          mockCommContract.TYPE_STATUS_UPDATE,
          99,
          mockCommContract.PRIORITY_NORMAL,
          "Invalid Channel",
          "Message",
          mockCommContract.contractOwner,
      )
      
      expect(result.error).toBe("ERR-INVALID-CHANNEL")
    })
  })
  
  describe("Communication Status Updates", () => {
    beforeEach(() => {
      // Send a communication for status update tests
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      mockCommContract.sendCommunication(
          customer,
          1,
          mockCommContract.TYPE_STATUS_UPDATE,
          mockCommContract.CHANNEL_EMAIL,
          mockCommContract.PRIORITY_NORMAL,
          "Test Communication",
          "Test message",
          mockCommContract.contractOwner,
      )
    })
    
    it("should update communication status successfully", () => {
      const result = mockCommContract.updateCommunicationStatus(
          1,
          mockCommContract.STATUS_DELIVERED,
          "Email delivered successfully",
          mockCommContract.contractOwner,
      )
      
      expect(result.success).toBe(true)
      
      const communication = mockCommContract.getCommunicationDetails(1)
      expect(communication.status).toBe(mockCommContract.STATUS_DELIVERED)
      expect(communication.deliveredDate).toBeTruthy()
      expect(communication.notes).toBe("Email delivered successfully")
    })
    
    it("should set read timestamp correctly", () => {
      const result = mockCommContract.updateCommunicationStatus(
          1,
          mockCommContract.STATUS_READ,
          "Customer opened email",
          mockCommContract.contractOwner,
      )
      
      expect(result.success).toBe(true)
      
      const communication = mockCommContract.getCommunicationDetails(1)
      expect(communication.status).toBe(mockCommContract.STATUS_READ)
      expect(communication.readDate).toBeTruthy()
    })
    
    it("should reject status update from wrong agent", () => {
      const otherAgent = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      mockCommContract.registerCommunicationAgent(
          otherAgent,
          "Other Agent",
          "Support",
          3,
          ["EN"],
          mockCommContract.contractOwner,
      )
      
      const result = mockCommContract.updateCommunicationStatus(
          1,
          mockCommContract.STATUS_DELIVERED,
          "Unauthorized update",
          otherAgent,
      )
      
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
    
    it("should reject invalid status", () => {
      const result = mockCommContract.updateCommunicationStatus(1, 99, "Invalid status", mockCommContract.contractOwner)
      
      expect(result.error).toBe("ERR-INVALID-STATUS")
    })
  })
  
  describe("Satisfaction Surveys", () => {
    it("should create satisfaction survey successfully", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const result = mockCommContract.createSatisfactionSurvey(
          customer,
          1,
          8,
          7,
          9,
          8,
          9,
          "Great service overall",
          customer,
      )
      
      expect(result.success).toBe(1)
      expect(mockCommContract.averageSatisfactionScore).toBe(8)
      
      const survey = mockCommContract.getSatisfactionSurvey(1)
      expect(survey.overallSatisfaction).toBe(8)
      expect(survey.followUpRequired).toBe(false) // Score >= 7
    })
    
    it("should mark low satisfaction for follow-up", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const result = mockCommContract.createSatisfactionSurvey(customer, 1, 5, 4, 6, 5, 4, "Poor experience", customer)
      
      expect(result.success).toBe(1)
      
      const survey = mockCommContract.getSatisfactionSurvey(1)
      expect(survey.followUpRequired).toBe(true) // Score < 7
    })
    
    it("should reject survey from non-customer", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const nonCustomer = "ST3PF13W7Z0RRM42A8VZRVFQ75SV1K26RXEP8YGKJ"
      const result = mockCommContract.createSatisfactionSurvey(
          customer,
          1,
          8,
          7,
          9,
          8,
          9,
          "Unauthorized survey",
          nonCustomer,
      )
      
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
    
    it("should reject invalid satisfaction scores", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const result = mockCommContract.createSatisfactionSurvey(customer, 1, 15, 7, 9, 8, 9, "Invalid score", customer)
      
      expect(result.error).toBe("ERR-INVALID-SATISFACTION-SCORE")
    })
    
    it("should calculate satisfaction average correctly", () => {
      const customer1 = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const customer2 = "ST3PF13W7Z0RRM42A8VZRVFQ75SV1K26RXEP8YGKJ"
      
      // First survey: score 8
      mockCommContract.createSatisfactionSurvey(customer1, 1, 8, 7, 9, 8, 9, "Good service", customer1)
      
      // Second survey: score 6
      mockCommContract.createSatisfactionSurvey(customer2, 2, 6, 5, 7, 6, 7, "Average service", customer2)
      
      expect(mockCommContract.averageSatisfactionScore).toBe(7) // (8 + 6) / 2
    })
  })
  
  describe("Warranty Management", () => {
    it("should create warranty record successfully", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const result = mockCommContract.createWarrantyRecord(
          customer,
          "PROD-12345",
          1,
          "TechCorp",
          "Extended Warranty",
          Date.now() - 86400000,
          Date.now() + 31536000000,
          500,
          mockCommContract.contractOwner,
      )
      
      expect(result.success).toBe(1)
      
      const warranty = mockCommContract.getWarrantyRecord(1)
      expect(warranty.customerId).toBe(customer)
      expect(warranty.manufacturer).toBe("TechCorp")
      expect(warranty.claimStatus).toBe("Submitted")
      expect(warranty.claimAmount).toBe(500)
    })
    
    it("should update warranty status successfully", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      
      // Create warranty record first
      mockCommContract.createWarrantyRecord(
          customer,
          "PROD-12345",
          1,
          "TechCorp",
          "Extended Warranty",
          Date.now() - 86400000,
          Date.now() + 31536000000,
          500,
          mockCommContract.contractOwner,
      )
      
      // Update status
      const result = mockCommContract.updateWarrantyStatus(
          1,
          "Approved",
          "Warranty claim approved for full amount",
          mockCommContract.contractOwner,
      )
      
      expect(result.success).toBe(true)
      
      const warranty = mockCommContract.getWarrantyRecord(1)
      expect(warranty.claimStatus).toBe("Approved")
      expect(warranty.notes).toBe("Warranty claim approved for full amount")
    })
    
    it("should reject warranty creation from unauthorized agent", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const unauthorizedUser = "ST3PF13W7Z0RRM42A8VZRVFQ75SV1K26RXEP8YGKJ"
      const result = mockCommContract.createWarrantyRecord(
          customer,
          "PROD-12345",
          1,
          "TechCorp",
          "Extended Warranty",
          Date.now(),
          Date.now() + 31536000000,
          500,
          unauthorizedUser,
      )
      
      expect(result.error).toBe("ERR-AGENT-NOT-FOUND")
    })
    
    it("should reject warranty update from wrong agent", () => {
      const customer = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      const otherAgent = "ST2CY5V39NHDPWSXMW9QDT3HC3GD6Q6XX4CFRK9AG"
      
      // Register other agent
      mockCommContract.registerCommunicationAgent(
          otherAgent,
          "Other Agent",
          "Support",
          3,
          ["EN"],
          mockCommContract.contractOwner,
      )
      
      // Create warranty with contract owner
      mockCommContract.createWarrantyRecord(
          customer,
          "PROD-12345",
          1,
          "TechCorp",
          "Extended Warranty",
          Date.now(),
          Date.now() + 31536000000,
          500,
          mockCommContract.contractOwner,
      )
      
      // Try to update with other agent
      const result = mockCommContract.updateWarrantyStatus(1, "Approved", "Unauthorized update", otherAgent)
      
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
  })
  
  describe("Communication Templates", () => {
    it("should create communication template successfully", () => {
      const result = mockCommContract.createCommunicationTemplate(
          "Return Confirmation",
          mockCommContract.TYPE_STATUS_UPDATE,
          "Return #{RETURN_ID} Confirmed",
          "Your return for {PRODUCT_NAME} has been confirmed.",
          ["RETURN_ID", "PRODUCT_NAME"],
          mockCommContract.contractOwner,
      )
      
      expect(result.success).toBe(1)
      
      const template = mockCommContract.communicationTemplates.get(1)
      expect(template.templateName).toBe("Return Confirmation")
      expect(template.communicationType).toBe(mockCommContract.TYPE_STATUS_UPDATE)
      expect(template.active).toBe(true)
    })
    
    it("should reject template creation from non-owner", () => {
      const nonOwner = "ST3PF13W7Z0RRM42A8VZRVFQ75SV1K26RXEP8YGKJ"
      const result = mockCommContract.createCommunicationTemplate(
          "Unauthorized Template",
          mockCommContract.TYPE_STATUS_UPDATE,
          "Subject",
          "Message",
          [],
          nonOwner,
      )
      
      expect(result.error).toBe("ERR-NOT-AUTHORIZED")
    })
    
    it("should reject invalid communication type", () => {
      const result = mockCommContract.createCommunicationTemplate(
          "Invalid Template",
          99,
          "Subject",
          "Message",
          [],
          mockCommContract.contractOwner,
      )
      
      expect(result.error).toBe("ERR-INVALID-STATUS")
    })
  })
})

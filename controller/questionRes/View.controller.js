sap.ui.define([
	"sap/base/util/UriParameters",
	"sap/base/util/deepClone",
	"sap/ui/Device",
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/json/JSONModel",
	"sap/m/Popover",
	"sap/m/Button",
	"sap/m/library",
	"sap/ui/core/dnd/DragInfo",
	"sap/f/dnd/GridDropInfo",
	"sap/ui/core/library",
	"sap/m/MessageToast",
	"sap/m/MessageBox",
	"sap/ui/core/Fragment",
	"../modules/Base",
	"../modules/ConfigValueDialogController",
	"sap/ui/model/Filter",
	"com/bosch/rbf0/cara/configcatalogue/controller/questionareRepo/ProcessExplanation",
	"com/bosch/rbf0/cara/configcatalogue/controller/questionareRepo/QuestionAttachment"
], function (UriParameters, deepClone, Device, Controller, JSONModel, Popover, Button, library, DragInfo, GridDropInfo, coreLibrary,
	MessageToast, MessageBox,
	Fragment, Base, ConfigValueDialogController, Filter, ProcessExplanation, QuestionAttachment) {
	"use strict";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.questionRes.View", {
		// Override
		navBack: function (){
			let that = this;
			if (that.getModel("displayModel").getProperty("/countQuesChanged") > 0){
				that.openNavConfirmDialog().then(
					(sAction)=>{
						if (sAction === sap.m.MessageBox.Action.YES){
							Base.prototype.navBack.apply(that);
						}
				})
			} else {
				Base.prototype.navBack.apply(that);
			}
		},

		onInit: function () {
			Base.prototype.onInit.apply(this);
			this.getView().setModel(new JSONModel(), "dataModel");
			this.getView().setModel(new JSONModel({
				questionResponseLayout: sap.f.LayoutType.OneColumn
			}), "displayModel");
			this.getView().setModel(new JSONModel(), "formModel");
			this.getView().setModel(new JSONModel(), "selectionModel");

			this.getOwnerComponent().getRouter().getRoute("QuestionRes-view").attachPatternMatched(this.onRouteMatched, this);
		},

		onAfterRendering: function (oEvent) {
			Base.prototype.onAfterRendering.apply(this);

			this.responseTab.emptifyProcessTable.call(this);
			this.responseTab.emptifyReponseTable.call(this);

			this.responseTab.refresh.call(this);
			this.responseTab.fillResponseStatus.call(this);
			this.processDependentTab.fillConfigValueTable.call(this);
			this.processDependentTab.refreshConfigValue.call(this);
			this.processIndependentTab.fillProcessIndependentTable.call(this);

			this.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.OneColumn);
		},

		onRouteMatched: function (oEvent) {
			let oArg = oEvent.getParameter("arguments");
			if (oArg && oArg["?query"]) {
				let oUrlParam = {};
				for (let [sKey] of Object.entries(oArg["?query"])) {
					oUrlParam[sKey] = decodeURIComponent(oArg["?query"][sKey]);
				}
				this.getModel("selectionModel").setProperty("/urlParam", oUrlParam);
			}
		},

		onIconTabBarSelect: function (oEvent){
			let sKey = oEvent.getParameter("key");
			if (sKey !== "maintainConfigValue"){
				this.byId("idIconTabBarMain").getItems().find((oItem) => oItem.getKey() === "maintainConfigValue").setEnabled(false);
			}
		},

		questionAttachment: QuestionAttachment,
		responseTab: {
			processExplanation: new ProcessExplanation(),
			getProcessTable: function () {
				return this.byId("processTable");
			},

			getResponseTable: function () {
				return this.byId("responseTable");
			},

			emptifyProcessTable: function (){
				let oProcessTable = this.responseTab.getProcessTable.call(this);
				let sPath = oProcessTable.getBinding("rows").getPath();
				let oModel = oProcessTable.getBinding("rows").getModel();
				oModel.setProperty(sPath, []);
				if (this.responseTab.getProcessTable.call(this).getSelectedIndices().length > 0){
					let iIndex = this.responseTab.getProcessTable.call(this).getSelectedIndices()[0];
					this.responseTab.getProcessTable.call(this).removeSelectionInterval(iIndex, iIndex); 
				}
			},

			emptifyReponseTable: function (){
				let oReponseTable = this.responseTab.getResponseTable.call(this);
				let sPath = oReponseTable.getBinding("items").getPath();
				let oModel = oReponseTable.getBinding("items").getModel();
				oModel.setProperty(sPath, []);
				this.responseTab.getResponseTable.call(this).removeSelections(true, true);
			},

			_setRootData: function (aData) {
				this.getModel("dataModel").setProperty("/questionList", aData);
			},

			_getRootData: function () {
				return this.getModel("dataModel").getProperty("/questionList");
			},

			_getRootDataPathFromPath (sCurrrentWorkingPath){
				return sCurrrentWorkingPath.replace("/questionList", "/quetionListTmp");
			},

			_setCurrentWorkingData: function (aData) {
				this.getModel("dataModel").setProperty("/questionListTemp", aData);
			},

			_getCurrentWorkingData: function () {
				return this.getModel("dataModel").getProperty("/questionListTemp");
			},

			enableResponseTableDefaultMode: function () {
				let that = this;
				// Enable edit mode
				this.responseTab.getResponseTable.call(that).bindItems({
					path: "dataModel>/questionList",
					template: that.responseTab._getDefaultTemplate.call(this)
				});

				this.getModel("displayModel").setProperty("/enableSaveBtn", false);
				this.getModel("displayModel").setProperty("/enableCancelBtn", false);
				this.getModel("displayModel").setProperty("/enableEditBtn", true);
				this.getModel("displayModel").setProperty("/countQuesChanged", 0);
			},

			fillResponseStatus: function () {
				let that = this;
				that.getService().getAllResponseStatus().then((aData) => {
					that.getModel("dataModel").setProperty("/responseStatusList", aData);
				})
			},

			// Return of entries of payload
			createQuesResponseTransactionPayload: function (oSourceData, oCurrentData) {
				let aTransactionData = [];

				// Only update changed data
				let {
					isQuestionResChange,
					isInscopeChange,
					isResAttachmentChange
				} = this.responseTab._checkIfQuestionChanged(oSourceData, oCurrentData);
				if (isInscopeChange) {
					aTransactionData.push({
						method: "Update",
						type: "Inscope",
						payload: this.responseTab._mapTableData2QuestionInscopeBasicPayload.call(this, oCurrentData)
					});
				}
				if (isQuestionResChange) {
					aTransactionData.push({
						method: "Update",
						type: "Question",
						payload: this.responseTab._mapTableData2QuestionResponseBasicPayload.call(this, oCurrentData)
					});
				}
				if (isResAttachmentChange) { // Response, attachment
					let oBasicPayload = this.responseTab._mapTableData2ResponseAttachmentBasicPayload.call(this, oCurrentData);
					aTransactionData = aTransactionData.concat(oCurrentData.attachment.reduce((aSum, oAttachmentInfo) => {
						// If attachment has change create payload
						if (oAttachmentInfo.Status === "NoChange") {} else if (oAttachmentInfo.Status === "Replaced") {

							aSum.push({
								method: "Delete",
								type: "Attachment",
								payload: Object.assign({}, oBasicPayload, {
									Oldfilename: oAttachmentInfo.removeInfo.Filename,
									Filename: "",
									Mimetype: oAttachmentInfo.removeInfo.Mimetype
								})
							});

							aSum.push({
								method: "Create",
								type: "Attachment",
								payload: Object.assign({}, oBasicPayload, {
									Oldfilename: "",
									Filename: oAttachmentInfo.Filename,
									Mimetype: oAttachmentInfo.Mimetype,
									fileBlob: oAttachmentInfo.fileBlob
								})
							});
						} else if (oAttachmentInfo.Status === "Removed") {
							aSum.push({
								method: "Delete",
								type: "Attachment",
								payload: Object.assign({}, oBasicPayload, {
									Oldfilename: oAttachmentInfo.removeInfo.Filename,
									Filename: "",
									Mimetype: oAttachmentInfo.removeInfo.Mimetype
								})
							});
						} else if (oAttachmentInfo.Status === "New") {
							aSum.push({
								method: "Create",
								type: "Attachment",
								payload: Object.assign({}, oBasicPayload, {
									Oldfilename: "",
									Filename: oAttachmentInfo.Filename,
									Mimetype: oAttachmentInfo.Mimetype,
									fileBlob: oAttachmentInfo.fileBlob
								})
							});
						}

						return aSum;
					}, []));
				}

				return aTransactionData;
			},

			_mapTableData2ResponseAttachmentBasicPayload: function (oTableData) {
				return {
					Projid: oTableData.Projid,
					SubscenarioId: oTableData.l2_id,
					L3Id: oTableData.L3Id,
					Legal: oTableData.Legal,
					Solmanid: oTableData.solmanid,
					Cocode: oTableData.Cocode,
					Plant: oTableData.Plant,
					Bmsprocess: oTableData.Bmsprocess,
					Quescounter: oTableData.Quescounter,
					L3vOccId: oTableData.l3voccid,
					L3OccId: oTableData.l3occid,
					L2OccId: oTableData.l2occid,
					Version: "", // This may will be override
					Filename: "", // This may will be override
					
					// Response: oTableData.response,
				}
			},

			_mapTableData2QuestionResponseBasicPayload: function (oTableData) {
				let oPayload = {
					...oTableData
				};
				// oPayload.inscope = oPayload.inscope === "yes" ? true : false;
				delete oPayload.inscope;
				delete oPayload.attachment;
				delete oPayload.__metadata;
				delete oPayload.allowFetchAttachment;
				return oPayload;
			},

			_mapTableData2QuestionInscopeBasicPayload: function (oTableData) {
				let oPayload = {
					...oTableData
				};
				oPayload.Rollout = oTableData.inscope;
				oPayload.L3vOccId = oTableData.l3voccid;
				oPayload.Solmanid = oTableData.solmanid,
				
				delete oPayload.inscope;
				delete oPayload.attachment;
				delete oPayload.__metadata;
				delete oPayload.allowFetchAttachment;
				return oPayload;
			},

			onExlanationBtnPress: function (oEvent) {
				let oButton = oEvent.getSource();
				let oProcess = oEvent.getSource().getBindingContext("dataModel").getObject(); 
				let oView = this.getView();

				// create popover
				if (!this._pExplanationPopover) {
					this._pExplanationPopover = Fragment.load({
						id: oView.getId(),
						name: "com.bosch.rbf0.cara.configcatalogue.view.questionRepo.ProcessExplanationPopover",
						controller: this
					}).then(function(oPopover) {
						oView.addDependent(oPopover);
						return oPopover;
					});
				}
				this._pExplanationPopover.then(function(oPopover) {
					oPopover.openBy(oButton);
					this.responseTab.processExplanation.initProcessExplanation(this, "idProcessExplanationView", oProcess, "View")
				}.bind(this));
			},
			
			onViewAttachmentBtnPress: function (oEvent){
				let that = this;
				// map from question payload to attachment payload
				let oQuestion =  oEvent.getSource().getBindingContext("dataModel").getObject();
				let oButton = oEvent.getSource();
				let oView = that.getView();
	
				// create popover
				if (!that._pQuestAttachmentPopover) {
					that._pQuestAttachmentPopover = Fragment.load({
						id: oView.getId(),
						name: "com.bosch.rbf0.cara.configcatalogue.view.questionRepo.QuestionAttachmentPopover",
						controller: that
					}).then(function(oPopover) {
						oView.addDependent(oPopover);
						return oPopover;
					});
				}
	
				that._pQuestAttachmentPopover.then(function(oPopover) {
					oPopover.openBy(oButton);
					// Build question
					let oQuestionAttachmentPayload = {
						L3vOccId: oQuestion.l3voccid,
						L3OccId: oQuestion.l3occid,
						L2OccId: oQuestion.l2occid,
						Quescounter: oQuestion.Quescounter
					}
					that.questionAttachment.init.call(that, oQuestionAttachmentPayload, oPopover);
				});
			},

			onProcessTableSelectionChange: function (oEvent) {
				if (oEvent.getSource().getSelectedIndices().length > 0 ){
					let oData = oEvent.getParameter("rowContext").getObject();
					let aQuestionList = oData.questionList;
					this.getModel("dataModel").setProperty("/currentProcessQuestionList", aQuestionList);
					this.responseTab.getResponseTable.call(this).removeSelections(true, true);
					this.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.TwoColumnsMidExpanded);
				}
			},

			onRowActionPress: function (oEvent){
				let oProcessTable = this.responseTab.getProcessTable.call(this);
				let iIndex = oEvent.getSource().getParent().getParent().getIndex();
				oProcessTable.setSelectedIndex(iIndex);
			},

			onTableSelectionChange: function (oEvent) {
				if (oEvent.getParameter("listItem")){
					let oData = oEvent.getParameter("listItem").getBindingContext("dataModel").getObject();
					this.getView().getModel("formModel").setProperty("/", oData);
					this.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.ThreeColumnsMidExpanded);

					let iIndex = this.responseTab.getCurrentWorkingDataIndex.call(this, oData);
					this.getModel("displayModel").setProperty("/selectedQuestionIndex",  iIndex);
				} else {
					this.getModel("displayModel").setProperty("/selectedQuestionIndex",  -1)
				}
			},

			genericAttachmentBtnPressHandler: function (oItem) {
				let that = this;
				let sPath = oItem.getBindingContext("dataModel").getPath();
				let oQuestion = oItem.getBindingContext("dataModel").getObject();

				let {
					Cocode,
					Legal,
					Plant,
					Projid,
					Processtable
				} = this.getModel("selectionModel").getProperty("/urlParam");

				let {
					L3Id,
					solmanid,
					l2_id,
					Quescounter
				} = oQuestion;

				if (oQuestion.allowFetchAttachment) {
					that.setBusy(true);
					that.getService().getAllResponseAttachment(Projid, Plant, Legal, Cocode, Processtable, l2_id, L3Id, solmanid, Quescounter).then((
						aAttachment) => {
						oQuestion.attachment = aAttachment;
						oQuestion.attachment = aAttachment.map((oResVar) => {
							return {
								Filename: oResVar.Filename,
								Mimetype: oResVar.Mimetype,
								Value: oResVar.Value,
								Status: "NoChange" // Local value, don't submit to BE
							}
						});

						oQuestion.allowFetchAttachment = false;
						that.responseTab.openFileUploadDialog.call(that, oQuestion.attachment);

					}).finally(() => {
						that.setBusy(false);
					})
				} else {
					that.responseTab.openFileUploadDialog.call(that, oQuestion.attachment);
				}
			},

			openFileUploadDialog: function (aAttachmentInfo) {
				let that = this;
				let oView = that.getView();
				if (!that.getFileUploadDialog()) {
					// set the view to busy state
					oView.setBusy(true);
					// load asynchronous XML fragment
					Fragment.load({
						id: oView.getId(),
						name: "com.bosch.rbf0.cara.configcatalogue.view.fragment.FileUploader",
						controller: that
					}).then(function (oDialog) {
						oView.setBusy(false);
						oView.addDependent(oDialog);
						oDialog.open();

						// Extract row context
						that.fileUploader._setUploadedAttachmentListData.call(that, aAttachmentInfo);
					});
				} else {
					this.getFileUploadDialog().open();
					// Extract row context
					that.fileUploader._setUploadedAttachmentListData.call(that, aAttachmentInfo);
				}
			},

			refresh: function () {
				let that = this;
				let {
					Cocode,
					Legal,
					Plant,
					Projid,
					Processtable,
					Bms
				} = that.getModel("selectionModel").getProperty("/urlParam");

				that.setBusy(true);
				// Get all question response
				that.getService().getAllQuestionResponse(Projid, Plant, Legal, Cocode, Processtable).then((aQuestionData) => {
					// Init data, add some default properties
					aQuestionData.forEach((oQuestion) => {
						oQuestion.allowFetchAttachment = true;
						oQuestion.attachment = [];
					});

					// Sperate working data from root data
					that.responseTab._setRootData.call(that, aQuestionData);
					let aClonedData = deepClone(aQuestionData);
					that.responseTab._setCurrentWorkingData.call(that, aClonedData);

					// Create array to check change status, for display only
					that.getModel("displayModel").setProperty("/questionChangeList", Array.apply(false, Array(aClonedData.length)));
					that.getModel("displayModel").setProperty("/countQuesChanged", 0);
					that.getModel("displayModel").setProperty("/questionErrorList", Array.apply(false, Array(aClonedData.length)));
					that.getModel("displayModel").setProperty("/countQuesError", 0);
					that.getModel("displayModel").setProperty("/enableFooter", false);

					return aClonedData;
				})
				.then((aQuestionRes) => {
					// Get all process table
					that.getService().getAllQuesResProcessTable(Bms, Projid, Plant, Legal, Cocode, Processtable).then((aData) => {
						let mProcessMap = {};
						let aDisplayData = [];
						for (let oData of aData) {
							oData.__metadata = null;
							oData.questionList = aQuestionRes.filter((oQuestionRes) => {
								return [oQuestionRes.L3Id, oQuestionRes.l2_id, oQuestionRes.solmanid].includes(oData.ProcessId)
								&& [oQuestionRes.l3voccid	, oQuestionRes.l3occid	, oQuestionRes.l2occid	].includes(oData.OccId)
							});
							oData.inscope = oData.questionList.length > 0 ? oData.questionList[0].inscope : false;
							// Merge information, sometime node was created with child property only
							mProcessMap[oData.ProcessId] = Object.assign(oData, mProcessMap[oData.ProcessId]);
							if (mProcessMap[oData.ParentId]) {
								mProcessMap[oData.ParentId].childs = mProcessMap[oData.ParentId].childs || [];
								mProcessMap[oData.ParentId].childs.push(mProcessMap[oData.ProcessId]);
							} else {

							}
						}

						for (let [key, value] of Object.entries(mProcessMap)) {
							// If parentId not empty, and parent not exist
							if (!mProcessMap[value.ParentId]) {
								aDisplayData.push(value);
							}
						}
						that.getModel("dataModel").setProperty("/processList", aDisplayData);
					})
				})
				.finally(() => {
					that.setBusy(false);
				})
			},

			onSaveBtnPress: function (oEvent) {
				// This is temp data because is in edit mode
				let that = this;
				this.openBusyDialog("...saving").then((oBusyDialog)=>{
					let aSourceData = that.responseTab._getRootData.call(that)
					let aTempData = that.responseTab._getCurrentWorkingData.call(that);
					let aTransaction = aTempData.reduce((aSum, oCurrentData, iIndex) => {
						let aNewPayload = that.responseTab.createQuesResponseTransactionPayload.call(that, aSourceData[iIndex], oCurrentData);
						aSum = aSum.concat(aNewPayload);
						return aSum;
					}, []);

					let aPromise = aTransaction.map((oTransaction) => {
						if (oTransaction.type == "Attachment" && oTransaction.method == "Create") {
							return that.getService().createResponseAttachment(oTransaction.payload);
						} else if (oTransaction.type == "Attachment" && oTransaction.method == "Update") {
							return that.getService().updateResponseAttachment(oTransaction.payload);
						} else if (oTransaction.type == "Attachment" && oTransaction.method == "Delete") {
							return that.getService().deleteResponseAttachment(oTransaction.payload);
						} else if (oTransaction.type == "Question" && oTransaction.method == "Update") {
							return that.getService().updateQuestionResponse(oTransaction.payload, oTransaction.payload);
						} else if (oTransaction.type == "Inscope" && oTransaction.method == "Update") {
							return that.getService().updateScope(oTransaction.payload, {
								Rollout: oTransaction.payload.Rollout
							});
						}
					})
					Promise.allSettled(aPromise).then(() => {
						oBusyDialog.close();
						MessageBox.success("Save success");
					}).catch(() => {
						oBusyDialog.close();
						MessageBox.error("Error while trying to save !");
					}).finally(() => {
						that.responseTab.refresh.call(that);
						that.responseTab.fillResponseStatus.call(that);
						if (that.responseTab.getProcessTable.call(that).getSelectedIndices().length > 0){
							let iIndex = that.responseTab.getProcessTable.call(that).getSelectedIndices()[0];
							that.responseTab.getProcessTable.call(that).removeSelectionInterval(iIndex, iIndex); 
						}
						that.responseTab.getResponseTable.call(that).removeSelections(true, true);
						that.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.OneColumn);
					})
				});
			},

			onCancelBtnPress: function (oEvent) {
				this.responseTab.refresh.call(this); //Init working session, if there's any changes enable save toolbar
				this.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.OneColumn);
			},

			onTextAreaLiveChange: function (oEvent) {
				// Update data now 
				let oQuestionTable = this.responseTab.getResponseTable.call(this);
				let oSelectedItem = oQuestionTable.getSelectedItem();
				if (oSelectedItem){
					// Find index of the data
					let iIndex = this.responseTab.getCurrentWorkingDataIndex.call(this, oSelectedItem.getBindingContext("dataModel").getObject());
					this.responseTab.onDataChange.call(this, iIndex);
				}
			},

			onResponseStatusSelectChange: function (oEvent) {
				// Update data now 
				let oQuestionTable = this.responseTab.getResponseTable.call(this);
				let oSelectedItem = oQuestionTable.getSelectedItem();
				if (oSelectedItem){
					let sPropertyPath = oEvent.getSource().getBindingInfo("selectedKey").parts[0].path.replace("/", "");
					let oData = oSelectedItem.getBindingContext("dataModel").getObject();
					oData[sPropertyPath] = oEvent.getParameter("selectedItem").getKey();
					
					// Find index of the data
					let iIndex = this.responseTab.getCurrentWorkingDataIndex.call(this, oSelectedItem.getBindingContext("dataModel").getObject());
					this.responseTab.onDataChange.call(this, iIndex);
				}
			},

			onInscopeSelectChange: function (oEvent) {
				let that = this;
				let sPropertyToUpdate = oEvent.getSource().getBindingInfo("state").parts[0].path;
				// A process contain multiple questions, trigger 1 question change is enough
				let oData = oEvent.getSource().getParent().getBindingContext("dataModel").getObject().questionList[0];
				oData[sPropertyToUpdate] = oEvent.getParameter("state");
				let iIndex = this.responseTab.getCurrentWorkingDataIndex.call(this, oData);
				that.responseTab.onDataChange.call(that, iIndex);
			
				// this.responseTab.getProcessTable.call(that).setSelectedIndex(iIndex);
			},
			// Generic funcion for capturing changes
			onDataChange: function (iDataIndex) {
				if (iDataIndex <= -1){
					return;
				}
				
				let that = this;
				let aRootData = that.responseTab._getRootData.call(that);
				let aCurrentData = that.responseTab._getCurrentWorkingData.call(that);
				let bIsChanged = this.responseTab._checkIfQuestionChanged(
					aRootData[iDataIndex], aCurrentData[iDataIndex]).isChange;
					
				this.getModel("displayModel").setProperty("/questionChangeList" + "/" + iDataIndex, bIsChanged);
				let iCountChange = this.getModel("displayModel").getProperty("/questionChangeList").reduce(
					(iCount, bIsChanged) => {
						if (bIsChanged) {
							++iCount;
						}
						return iCount;
					}, 0);
				this.getModel("displayModel").setProperty("/countQuesChanged", iCountChange);
				
									
				// Check data, update error display
				// Question is changed and response is empty
				let bHasError = bIsChanged && !aCurrentData[iDataIndex].Response;
				this.getModel("displayModel").setProperty("/questionErrorList" + "/" + iDataIndex, bHasError);
				this.getModel("displayModel").setProperty("/countQuesError", this.getModel("displayModel").getProperty("/questionErrorList").reduce(
					(iCount, bHasError) => {
						if (bHasError) {
							++iCount;
						}
						return iCount;
					}, 0));
				
				if (iCountChange > 0){
					this.getModel("displayModel").setProperty("/enableFooter", true);
				}
			},
			
			getCurrentWorkingDataIndex: function (oCurrentWorkingData){
				return this.responseTab._getCurrentWorkingData.call(this).findIndex((oData) => oData == oCurrentWorkingData);
			},

			_checkIfQuestionChanged: function (oSourceQuestion, oCurrentQuestion) {
				let oRet = {
					isChange: false, // Summary status
					isQuestionResChange: false,
					isInscopeChange: false, // Inscope change
					isResAttachmentChange: false // Reponse and attachment change
				};
				// Only incope, response, attachment is allowed to change
				if (oSourceQuestion.inscope != oCurrentQuestion.inscope) {
					oRet.isInscopeChange = true;
				}
				if (oSourceQuestion.Response != oCurrentQuestion.Response) {
					oRet.isQuestionResChange = true;
				}

				if (oSourceQuestion.Status != oCurrentQuestion.Status) {
					oRet.isQuestionResChange = true;
				}

				// Check if any attachment has status != "NoChange"
				oRet.isResAttachmentChange = oRet.isResAttachmentChange || oCurrentQuestion.attachment.some((oAttachment) => oAttachment.Status !==
					"NoChange");
				oRet.isChange = oRet.isQuestionResChange || oRet.isResAttachmentChange || oRet.isInscopeChange;
				return oRet;
			},
		},

		fileUploader: {
			getUploadedAttachmentList: function () {
				return this.byId("uploadedFileList");
			},
			_setUploadedAttachmentListData: function (aData) {
				let oBinding = this.fileUploader.getUploadedAttachmentList.call(this).getBinding("items");
				let sPath = oBinding.getPath();
				let oModel = oBinding.getModel();
				oModel.setProperty(sPath, aData);
			},
			_getUploadedAttachmentListData: function (aData) {
				let oBinding = this.fileUploader.getUploadedAttachmentList.call(this).getBinding("items");
				let sPath = oBinding.getPath();
				let oModel = oBinding.getModel();
				return oModel.getProperty(sPath);
			},

			onAddAttachmentButtonPress: function (oEvent){
				let that = this;
				let oFile = that.byId("idFileUploaderView").getController().getFileBlob();
				
				let sFileName = oFile.name;
				let sFileType = oFile.type;

				let oBinding = that.fileUploader.getUploadedAttachmentList.call(that).getBinding("items");
				let sPath = oBinding.getPath();
				let oModel = oBinding.getModel();
				let aAttachmentInfo = oModel.getProperty(sPath);
				let bAdded = false;

				let oBindingContext = this.responseTab.getResponseTable.call(this).getSelectedItem().getBindingContext("dataModel").getObject();
				let oPayload =  Object.assign({}, this.responseTab._mapTableData2ResponseAttachmentBasicPayload(oBindingContext), {
					Filename: sFileName,
					Mimetype: sFileType
				})
			
				for (let oAttachment of aAttachmentInfo) {
					// Try to add to removed item
					if (oAttachment.Status === "Removed") {
						// Replace with new file
						oAttachment.Status = "Replaced";
						oAttachment.Filename = sFileName;
						oAttachment.Mimetype = sFileType;
						oAttachment.fileBlob = oFile;

						bAdded = true;
					}
				}

				if (!bAdded && aAttachmentInfo.length < 3) {
					// Try add new attachment
					aAttachmentInfo.push({
						Status: "New",
						Filename: sFileName,
						Mimetype: sFileType,
						fileBlob: oFile
					})
				}

				// Update attachment
				oModel.setProperty(sPath, aAttachmentInfo);
				that.fileUploader.getUploadedAttachmentList.call(that).getBinding("items").refresh(true);
			},
			onDeleteUploadedFile: function (oEvent) {
				let sPath = oEvent.getParameter("listItem").getBindingContext("selectionModel").getPath();
				let oAttachment = oEvent.getParameter("listItem").getBindingContext("selectionModel").getObject();
				if (oAttachment.Status == "NoChange") {
					oAttachment.removeInfo = { // This file was removed
						Filename: oAttachment.Filename,
						Mimetype: oAttachment.Mimetype
					}
					oAttachment.Status = "Removed";
				} else if (oAttachment.Status == "New") {
					// Just remove the attachment
					let aData = this.fileUploader._getUploadedAttachmentListData.call(this);
					let iIndex = aData.indexOf(oAttachment);
					if (iIndex > -1) {
						aData.splice(iIndex, 1);
					}
				} else if (oAttachment.Status == "Replaced") {
					// NoChange -> Removed -> Replace -> Removed
					// removeInfo already there, no need for update
					oAttachment.Status = "Removed";
				}

				oEvent.getSource().getBinding("items").refresh(true);;
			},
			onCloseBtnPress: function (oEvent) {
				let oTable = this.responseTab.getResponseTable.call(this);
				let oSelectedItem = this.responseTab.getResponseTable.call(this).getSelectedItem();
				// let sWorkingResponsePath = this.getModel("selectionModel").getProperty("/selectedResponsePath");
				let aAttachmentInfo = this.fileUploader._getUploadedAttachmentListData.call(this);
				this.getModel("dataModel").setProperty(oSelectedItem.getBindingContext("dataModel").getPath() + "/attachment", aAttachmentInfo);
				
				// Trigger item change of current item
				this.responseTab.onDataChange.call(this, this.responseTab.getCurrentWorkingDataIndex.call(this, oSelectedItem.getBindingContext("dataModel").getObject()));
				this.getFileUploadDialog().close();
			}
		},

		formTab: {
			onSaveBtnPress: function () {
				// Update form data to current working question
				let oBindingContext = this.responseTab.getResponseTable.call(this).getSelectedItem().getBindingContext("dataModel");
				let sSelectedItemPath = oBindingContext.getPath();
				let oModel = oBindingContext.getModel();
				let oData = oModel.getProperty(sSelectedItemPath);
				let oFormData = this.getModel("formModel").getProperty("/");

				oData.Question = oFormData.Question;
				oData.Response = oFormData.Response;

				// Trigger update
				oModel.setProperty(sSelectedItemPath, oData);
				this.formTab.hideForm.call(this);
			},

			onAttachmentBtnPress: function () {
				let oItem = this.responseTab.getResponseTable.call(this).getSelectedItem();
				this.responseTab.genericAttachmentBtnPressHandler.call(this, oItem);
			},

			hideForm: function () {
				this.getModel("displayModel").setProperty("/questionResponseLayout", sap.f.LayoutType.OneColumn);
				this.responseTab.getResponseTable.call(this).removeSelections();
			},

			formTextAreaFormatter: function (iSelectedQuestionIndex){
				if (iSelectedQuestionIndex != undefined && iSelectedQuestionIndex != -1){
					let oQuestion = this.responseTab._getRootData.call(this)[iSelectedQuestionIndex];
					if (["Released for Review", "Reviewed"].includes(oQuestion.Status)){
						return false;
					} else {
						return true;
					}
					
				} else {
					return true;
				}
			},
			openConfigValueVisibleFormatter: function (iSelectedQuestionIndex){
				if (iSelectedQuestionIndex != undefined && iSelectedQuestionIndex != -1){
					let oQuestion = this.responseTab._getRootData.call(this)[iSelectedQuestionIndex];
					if (oQuestion.workstream === "Configuration"){
						return true;
					} else {
						return false;
					}
					
				} else {
					return false;
				}
			},
			openConfigValueEnableFormatter : function (iSelectedQuestionIndex){
				if (iSelectedQuestionIndex != undefined && iSelectedQuestionIndex != -1){
					let oQuestion = this.responseTab._getRootData.call(this)[iSelectedQuestionIndex];
					return oQuestion.inscope;
				} else {
					return false;
				}
			},

			responseTextAreaFormatter: function (sValue, iSelectedQuestionIndex){
				if (iSelectedQuestionIndex != undefined && iSelectedQuestionIndex != -1 && this.getModel("displayModel").getProperty("/questionErrorList" + "/" + iSelectedQuestionIndex)){
					return sap.ui.core.ValueState.Error;
				};

				return sap.ui.core.ValueState.None;
			},
		},

		processDependentTab: Object.assign({
			refreshConfigValue: function (){
				this.byId("idFilterMessage").setVisible(false);
				this.byId("configValueTable").getBinding("items").filter([
					new Filter({
						path : 'Action', operator : 'EQ', value1 : 'Localized Settings (Plant Input Required)'
					})
				]);
			},
	
			getConfigValueTable: function () {
				return this.byId("configValueTable");
			},
			getDialogConfigValueTable: function () {
				return this.byId("idEditTable");
			},
			fillConfigValueTable: function () {
				let that = this;
				let {
					Cocode,
					Legal,
					Plant,
					Projid,
					Processtable
				} = this.getModel("selectionModel").getProperty("/urlParam");
				this.getService().getAllReport(Projid, Plant, Legal, Cocode, Processtable).then((aData) => {
					that.getModel("dataModel").setProperty("/configValueList", aData);
				})
			},
	
			onCloseMessageStrip: function (oEvent){
				this.processDependentTab.refreshConfigValue.call(this);
			},
			onOpenConfigValueBtnPress: function (oEvent){
				let oQuestionTable = this.responseTab.getResponseTable.call(this);
				let oSelectedItem = oQuestionTable.getSelectedItem();
				let sSolmanId = oSelectedItem.getBindingContext("dataModel").getProperty("solmanid");
				let sProcess = sSolmanId
					||  oSelectedItem.getBindingContext("dataModel").getProperty("L3Id")
					||  oSelectedItem.getBindingContext("dataModel").getProperty("l2_id");
	
				this.processDependentTab.getConfigValueTable.call(this).getBinding("items").filter([
						new Filter({
							path: "Solmanid",
							operator: sap.ui.model.FilterOperator.EQ,
							value1: sSolmanId
						}),
						new Filter({
							path: "Action",
							operator: sap.ui.model.FilterOperator.EQ,
							value1: 'Localized Settings (Plant Input Required)'
						})
					]
				)
				this.byId("idFilterMessage").setVisible(true);
				this.getModel("displayModel").setProperty("/configValueInitialProcess", sProcess);
				this.byId("idIconTabBarMain").getItems().find((oItem) => oItem.getKey() === "maintainConfigValue").setEnabled(true);
				this.byId("idIconTabBarMain").setSelectedKey("maintainConfigValue");
			},
			
			onConfigValueTableSelectionChange: function (oEvent){
				let oItem = oEvent.getSource().getSelectedItem();
				this.getModel("selectionModel").setProperty("/hasSelectedConfigValue", oItem != null);
			},

			onOpenConfigValue: function (oEvent) {
            
				// Start of POC Code added by Nivedita
				/*var ExcelPOCJsonModel = new JSONModel(), FileDataJSONModel = new JSONModel();
				var aExcelPOCData = [{
					"Plant": "1010",
					"PersRespnsbl": "000",
					"Name": "N.N."
				}];
				var aFilesData = [
					{"File1": [{"Plant": "1020", "PersRespnsbl": "001", "Name": "AB"},
								{"Plant": "1030", "PersRespnsbl": "002", "Name": "CD"},
								{"Plant": "1040", "PersRespnsbl": "003", "Name": "EF"}]}, 
					{"File2": [{"Plant": "1050", "PersRespnsbl": "004", "Name": "GH"},
								{"Plant": "1060", "PersRespnsbl": "005", "Name": "IJ"}]}
								];
				ExcelPOCJsonModel.setData({"PersRespForWCData": aExcelPOCData});
				FileDataJSONModel.setData({"PersRespForWCFileData": aFilesData});
				this.getView().setModel(ExcelPOCJsonModel, "ExcelPOCJSONModel");
				this.getView().setModel(FileDataJSONModel, "FileDataJSONModel");*/
				// End of POC Code added by Nivedita
	
				let oSelectedContext =  this.processDependentTab.getConfigValueTable.call(this).getSelectedItem().getBindingContext("dataModel").getObject();
				this.configValueDialog.openDialog.call(this, oSelectedContext)
			},
		}),

		processIndependentTab: {
			getTable: function () {
				return this.byId("processIndepentTable");
			},

			fillProcessIndependentTable: function (){
				let {
					Processtable
				} = this.getModel("selectionModel").getProperty("/urlParam");
				
				this.getService().getAllProcessIndependentConfiguration(Processtable).then((aData)=>{
					this.getModel("dataModel").setProperty("/processIndependentList", aData);
				})
			},

			onTableSelectionChange: function (oEvent){
				let oItem = oEvent.getSource().getSelectedItem();
				this.getModel("selectionModel").setProperty("/hasSelectedProcessIndependent", oItem != null);
			},

			
			onOpenConfigValue: function (oEvent) {
				let {Processtable} = this.getModel("selectionModel").getProperty("/urlParam");
				let oSelectedContext =  this.processIndependentTab.getTable.call(this).getSelectedItem().getBindingContext("dataModel").getObject();
				oSelectedContext.Proresp = Processtable; // Proresp is not avaiable in the entity yet
				this.configValueDialog.openDialog.call(this, oSelectedContext)
			},
		},

		configValueDialog: ConfigValueDialogController,

		getFileUploadDialog: function () {
			return this.byId("scopeUploadFileUploadDialog");
		}
	});
});
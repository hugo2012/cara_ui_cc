sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"../modules/Base",
	"../modules/DataTracking",
	"./QuestionTable",
	"./ProcessExplanation",
	"./QuestionAttachment",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/MessageBox",
	"sap/ui/core/Fragment",
	"sap/ui/export/Spreadsheet"
], function (Controller, Base, DataTracking, QuestionTable, ProcessExplanation, QuestionAttachment, JSONModel, Filter, FilterOperator, MessageBox, Fragment, Spreadsheet) {
	"use strict";

	const DETAIL_MODE_EXPLANATION = "Explantion";
	const DETAIL_MODE_QUESTION = "Question";

	return Base.extend("com.bosch.rbf0.cara.configcatalogue.controller.Main", {
		// Tracking data change on navigate back
		dataTracking: new DataTracking(function (oController){
			return oController.getView().getModel("dataModel").getProperty("/selectedProcessQuestionData")
		
		}),
		navBack: function (){
			this.navBackWithDataChecking();
		},

		onInit: function () {
			Base.prototype.onInit.apply(this);

		
			this.getProcessTable().attachUpdateFinished(function (oEvent) {
				var oTable = oEvent.getSource();
				var aItem = oTable.getItems();
				aItem.forEach(function (oItem) {
					let oBindedContext = oItem.getBindingContext("dataModel").getObject();

					// The root node: disable checkbox, do nothing
					if (oBindedContext && !["L2", "L3", "L3V"].includes(oBindedContext.LevelId)) {
						oItem.$().find(".sapMRb").addClass("disabledTreeSelectionCell");
					} else {
						oItem.$().find(".sapMRb").removeClass("disabledTreeSelectionCell");
					}
				})
			}.bind(this));
		},

		onAfterRendering: function () {
			Base.prototype.onAfterRendering.apply(this);
			this.getView().setModel(new JSONModel(), "dataModel");
			this.getView().setModel(new JSONModel(), "selectionModel");
			this.getView().setModel(new JSONModel({
				detailScreenRatio: "0%",
				enableHideDeactivated: true
			}), "displayModel");

			this.fillTemplateCb();
			this.fillLevelTable();
			this.fillWorkStreamCb();
			this.fillSubteamCb();
			this.fillCategoryCb();
			this.getIconTabBar().setSelectedKey(this.getIconTabBar().getItems()[0].getKey());
			this.processTable.enableDetailQuestionMode.call(this);
			this.questionTable.enableDefaultMode.call(this);
			this.processTable._checkDisplayProcessTableNoDataMessage.call(this);
			this.questionTable._clearCopiedQuestions.call(this);
		},

		fillTemplateCb: function () {
			this.getService().getAllBussinessProcessTemplate().then(
				function (aData) {
					this.getView().getModel("dataModel").setProperty("/BmsList", aData);
					let oItem = this.byId("BmsComboBox").getItemByKey("OE Processes (BBM)");
					this.byId("BmsComboBox").setSelectedItem(oItem);
					this.byId("BmsComboBox").fireSelectionChange({
						selectedItem: oItem
					})
				}.bind(this),
				function (oError) {});
		},
		fillProcessCb: function (sTemplate) {
			this.getService().getAllQuestionProcessProcessTable(sTemplate).then(
				function (aData) {
					this.getView().getModel("dataModel").setProperty("/BmsprocessList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillWorkStreamCb: function () {
			this.getService().getAllWorkStream().then(
				function (aData) {
					this.getView().getModel("dataModel").setProperty("/workstreamList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillCategoryCb: function () {
			this.getService().getAllQuestionCategory().then(
				function (aData) {
					this.getView().getModel("dataModel").setProperty("/categoryList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillSubteamCb: function () {
			this.getService().getAllSubteam().then(
				function (aData) {
					// Filter data by process table
					let {
						selectedProgram,
						selectedProcessTable
					} = this.getModel("selectionModel").getData();
					aData = aData.filter((oData) => oData.Proresp == selectedProcessTable && oData.Subprocess);
					this.getView().getModel("dataModel").setProperty("/subteamList", aData);
				}.bind(this),
				function (oError) {}.bind(this)
			);
		},
		fillLevelTable: function () {
			let aDisplayData = [];
			let mProcessMap = {};
			let {
				selectedProgram,
				selectedProcessTable
			} = this.getModel("selectionModel").getData();
			this.getService().getAllProcessLevel(selectedProgram, selectedProcessTable).then(
				function (aData) {
					for (let oData of aData) {
						oData.__metadata = null;
						// Merge information, sometime node was created with child property only
						mProcessMap[oData.ProcessId] = Object.assign(oData, mProcessMap[oData.ProcessId]);
						if (mProcessMap[oData.ParentId]) {
							mProcessMap[oData.ParentId].child = mProcessMap[oData.ParentId].child || [];
							mProcessMap[oData.ParentId].child.push(mProcessMap[oData.ProcessId]);
						} else {
							// Parent not exist, create new 
							// mProcessMap[oData.ParentId] = {
							// 	child: [mProcessMap[oData.ProcessId]]
							// }
						}
					}

					for (let [key, value] of Object.entries(mProcessMap)) {
						// If parentId not empty, and parent not exist
						if (!mProcessMap[value.ParentId]) {
							aDisplayData.push(value);
						}
					}

					this.getModel("dataModel").setProperty("/processTableTreeData", aDisplayData);
					this.getModel("dataModel").setProperty("/processesMap", mProcessMap);
				}.bind(this));
		},

		headerFilter: {
			getProcessTableFilter: function () {
				return this.byId("BmsprocessComboBox");
			},
			clearProcessTableFilter: function () {
				let oBinding = this.headerFilter.getProcessTableFilter.call(this).getBinding("items");
				oBinding.getModel().setProperty(oBinding.getPath(), []);
				this.headerFilter.getProcessTableFilter.call(this).clearSelection();
			},
			onTemplateChage: function (oEvent) {
				this.fillProcessCb(oEvent.getParameter("selectedItem").getKey());
				this.headerFilter.getProcessTableFilter.call(this).setEnabled(true);
				this.headerFilter.clearProcessTableFilter.call(this);
				this.processTable._checkDisplayProcessTableNoDataMessage.call(this);
				this.questionTable._clearCopiedQuestions.call(this);
			},
			onProcessTableChange: function (oEvent) {
				this.processTable._checkDisplayProcessTableNoDataMessage.call(this);
			},
			onSelectionChange: function (oEvent) {
				let {
					selectedProgram,
					selectedProcessTable
				} = this.getView().getModel("selectionModel").getData();

				this.fillLevelTable();
				this.fillSubteamCb();

				this.getProcessTable().removeSelections(true, true);

				console.log(selectedProgram);
			}
		},

		getProcessTable: function () {
			return this.byId("procesTable");
		},

		getQuestionTable: function () {
			return this.byId("questionTable");
		},

		getIconTabBar: function () {
			return this.byId("idIconTabBar");
		},

		processTable: {
			processExplanation: new ProcessExplanation(),
			processTableFatory: function (sId, oContext) {
				let sCustomMarginClass = oContext.getObject().LevelId + "MarginClass";
				return new sap.m.CustomTreeItem({
					content: [
						new sap.m.HBox({
							items: [
								new sap.m.VBox({
									items: [
										new sap.m.Text({
											text: "{dataModel>ProcessId}"
										}),
										new sap.m.Label({
											text: "{dataModel>Name}"
										})
									]
								}),
								new sap.m.Button({
									visible: "{dataModel>Explflag}", 
									type: sap.m.ButtonType.Ghost,
									icon: "sap-icon://hint",
									tooltip: "Explanation", 
									press: this.processTable.onProcessInfoBtnPress.bind(this)
								}).addStyleClass("sapUiSmallMarginBegin")
							]
						}).addStyleClass(sCustomMarginClass)
					]
				}).addStyleClass("processTreeItem")
			},
			onProcessInfoBtnPress: function (oEvent){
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
					this.processTable.processExplanation.initProcessExplanation(this, "idProcessExplanationView", oProcess, "View")
				}.bind(this));
			},
			onExandAllBtnPress: function (oEvent) {
				this.getProcessTable().expandToLevel(10);
				this.getProcessTable().fireSelectionChange({
					listItem: this.getProcessTable().getSelectedItem()
				})
			},
			onCollapseAllBtnPress: function (oEvent) {
				this.getProcessTable().collapseAll();
				this.getProcessTable().fireSelectionChange({
					listItem: this.getProcessTable().getSelectedItem()
				})
			},
			onUpdateStarted: function (oEvent) {
				let oTable = oEvent.getSource();
				oTable.setBusy(true, 0);
			},
			onUpdateFinished: function (oEvent) {
				let oTable = oEvent.getSource();
				oTable.setBusy(false, 0);
			},

			onQuestionBtnPress: function (oEvent){
				if (this.getModel("displayModel").getProperty("/processDetailMode") !== DETAIL_MODE_QUESTION){
					this.processTable.enableDetailQuestionMode.call(this);
				}
			},
	
			onExplanationBtnPress: function  (oEvent){
				if (this.getModel("displayModel").getProperty("/processDetailMode") !== DETAIL_MODE_EXPLANATION){
					this.getModel("displayModel").setProperty("/processDetailMode", DETAIL_MODE_EXPLANATION);
					this.byId("idQuestionDetailContainer").to(this.byId("idExplantionPage"));
					let oSelectedProcess = this.getModel("selectionModel").getProperty("/selectedProcess");
					if (oSelectedProcess){
						this.processExplanation.initProcessExplanation(this, "idProcessExplanationEdit", oSelectedProcess, "Edit");
					}
					
				}
			},

			onTableSelectionChange: function (oEvent) {
				// No change in current mode
				// Need to update the data base on new selected process
				if (oEvent.getSource().getSelectedItem()) {
					this.getView().getModel("displayModel").setProperty("/detailScreenRatio", "70%");
					this.getProcessTable().setWidth("60rem");
					let oSelectedProcess = oEvent.getSource().getSelectedItem().getBindingContext("dataModel").getObject();
					this.getModel("selectionModel").setProperty("/selectedProcess", oSelectedProcess);

					if (this.getModel("displayModel").getProperty("/processDetailMode") === DETAIL_MODE_QUESTION){
						this.questionTable.fillQuestionTable.call(this, this.getModel("selectionModel").getProperty("/selectedProcess"));
					} else {
						this.processExplanation.initProcessExplanation(this, "idProcessExplanationEdit", this.getModel("selectionModel").getProperty("/selectedProcess"), "Edit");
					}		
				} else {
					// No selected process
					this.getModel("selectionModel").setProperty("/selectedProcess", null);
					this.questionTable.clearQuestionTable.call(this);
				}
			},

			onFreeTextSearch: function (oEvent) {
				var aSearchFilter = [];
				var aProperty = ["ProcessId", "Name"];
				aProperty.forEach(function (sProperty) {
					aSearchFilter.push(new Filter({
						path: sProperty,
						operator: FilterOperator.Contains,
						value1: oEvent.getParameter("value")
					}));

				}, this);

				var oSearchFilter = new Filter({
					filters: aSearchFilter,
					and: false // Use OR
				});

				this.getProcessTable().getBinding("items").filter([oSearchFilter]);
				this.getProcessTable().fireSelectionChange({
					listItem: this.getProcessTable().getSelectedItem()
				})

			},

			enableDetailQuestionMode: function (){
				this.getModel("displayModel").setProperty("/processDetailMode", DETAIL_MODE_QUESTION);
					this.byId("idQuestionDetailContainer").to(this.byId("idQuestionPage"));
					let oSelectedProcess = this.getModel("selectionModel").getProperty("/selectedProcess");
					if (oSelectedProcess){
						this.questionTable.fillQuestionTable.call(this, oSelectedProcess);
					}
			},

			_checkDisplayProcessTableNoDataMessage: function () {
				let {
					selectedProgram,
					selectedProcessTable
				} = this.getView().getModel("selectionModel").getData();
				if (!selectedProgram || !selectedProcessTable) {
					this.getProcessTable().setNoDataText("Please select Program Name and Process Table");
				} else {
					this.getProcessTable().setNoDataText("No Data");
				}
			}

		},

		questionTable: QuestionTable,
		questionAttachment: QuestionAttachment,
		processExplanation: new ProcessExplanation(),
	});
});